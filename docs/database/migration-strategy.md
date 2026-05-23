# Migration Strategy — AppFatec

Documento conceitual de estratégia de migrações para o banco MongoDB do AppFatec. Não exige ferramenta de migration instalada no escopo TCC, mas registra as decisões operacionais que sustentam os PRDs 02–05.

---

## 1. Quando Migrações Rodam

Migrações são executadas **manualmente antes de cada deploy** que inclua mudanças de schema que afetem dados existentes. Cenários típicos:

- Adição de campo obrigatório com valor padrão que dados antigos não têm
- Renomeação de campo (fase read-both → write-new → drop-old)
- Conversão de tipo (ex.: `cpf` de número para string formatada)
- Backfill de índice novo em collection grande (roda separado, fora da janela de deploy)

Scripts de migration ficam em `backend/api/migrations/` com nome `YYYYMMDD-descricao.js` e são idempotentes (rodar duas vezes não causa dano).

---

## 2. Como Reverter

Toda migration deve ter uma função `down()` equivalente que desfaz a mudança. Antes de executar:

1. **Snapshot de backup** da collection afetada (ver seção 5).
2. Se a migration rodar parcialmente e falhar, executar `down()` manualmente — não há rollback automático em MongoDB sem transações de schema.
3. Para migrações de grande volume (> 10k documentos), usar `bulkWrite` em lotes de 500 para evitar timeout e permitir retomada.

Em Atlas, o **Point-in-Time Recovery** (PITR) cobre rollback de até 24h — usar como último recurso se `down()` não for suficiente.

---

## 3. Validação Pré/Pós

**Pré-execução:**
- Rodar `npm test` no backend — todos os testes de integração devem estar verdes.
- Verificar que a collection alvo tem backup recente (ver seção 5).
- Contar documentos na collection: `db.collectionName.countDocuments({})` — registrar o número.

**Pós-execução:**
- Recontar documentos — deve ser igual ao pré (ou ± delta esperado).
- Rodar `npm test` novamente — nenhum teste novo deve falhar.
- Para campos novos com `required: true`, verificar que `countDocuments({ campo: { $exists: false } })` retorna 0.
- Para índices, verificar com `db.collectionName.getIndexes()`.

---

## 4. Quem Monitora

No contexto TCC, o responsável é o desenvolvedor que abre o PR. Checklist obrigatório no PR que inclui migration:

- [ ] Script `migrations/YYYYMMDD-*.js` incluído com `up()` e `down()`
- [ ] Validação pré-execução rodada e registrada no PR
- [ ] Backup confirmado antes de rodar em produção (Atlas)
- [ ] Validação pós-execução documentada na descrição do PR

Em produção futura: o DBA (ou engenheiro on-call) monitora via Atlas Charts o tamanho e shape da collection por 30 min após a migration.

---

## 5. Backup Pré-Execução

**Atlas (produção):**
1. No Atlas UI → Cluster → `...` → **Download Backup** (para collections pequenas) ou ativar **Snapshot on Demand** antes do deploy.
2. Alternativamente, usar `mongodump` via Atlas CLI:
   ```bash
   mongodump --uri="$MONGODB_URI" --collection=<nome> --out=./backups/$(date +%Y%m%d)
   ```
3. Confirmar que o backup foi gerado antes de rodar qualquer migration em produção.

**Dev local (Docker):**
```bash
docker exec <mongo-container> mongodump --db=appfatec --out=/backup
docker cp <mongo-container>:/backup ./backups/local-$(date +%Y%m%d)
```

---

## Limitação: Transações em Dev Local

MongoDB exige **replica set** para transações ACID multi-document. O Atlas já roda com replica set — transações funcionam em produção e staging.

**Em dev local com Docker Compose**, o `mongo` sobe como standalone por padrão — `session.withTransaction()` lança `MongoServerError: Transaction numbers are only allowed on a replica set member`. Opções:

1. **Tolerada no escopo TCC:** rodar sem transações localmente; a consistência em produção (Atlas) é garantida.
2. **Contorno para dev:** converter o serviço `mongo` no `docker-compose.yml` para replica set de um nó:
   ```yaml
   command: ["--replSet", "rs0", "--bind_ip_all"]
   ```
   E inicializar com `rs.initiate()` uma vez via `mongosh`. Adicionar `healthcheck` que aguarda o replica set estar pronto.
3. **Contorno alternativo:** usar `MONGO_URI` apontando para um Atlas free tier (M0) em dev — mesma paridade de produção, sem configuração local.

A abordagem (1) é a adotada neste TCC. Controllers com transações devem checar o ambiente:
```js
// Transações só rodam onde replica set está disponível (produção/Atlas)
const useTransactions = process.env.NODE_ENV === 'production';
```
