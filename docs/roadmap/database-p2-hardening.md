# Roadmap DB — P2: Observabilidade e Hardening (TCC)

**Escopo:** Backend — observabilidade, resiliência, qualidade
**Origem:** [database-maturity.md](./database-maturity.md)

P2 = melhorias importantes que podem entrar pós-launch com plano documentado.

---

## 1. Paginação em endpoints admin

**Por quê:** Endpoints `GET /api/admin/*` que retornam listas podem consumir muita memória em clientes.

### Remediação

Adicionar paginação padrão em listagens admin. Exemplo:

```javascript
exports.getAllStudents = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 20);
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    User.find({ role: 'aluno' })
      .select('-senha')
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments({ role: 'aluno' })
  ]);

  res.json({
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
};
```

Aplicar padrão em `getAllSubjects()`, `getAllCourses()`.

### Como verificar

`GET /api/admin/students?page=2&limit=10` retorna metadata de paginação.

---

## 2. Backup + restore Atlas com validação

**Por quê:** Garantir que dados podem ser recuperados em caso de corrupção/delete acidental.

### Remediação

1. **Verificação periódica:** Restaurar snapshot Atlas em staging ambiente mensalmente (manual ou via script).

2. **Backup adicional para S3/R2** (opcional, mas recomendado):
```yaml
# .github/workflows/db-backup.yml
on:
  schedule:
    - cron: '0 3 * * *'  # 03:00 UTC diário
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - run: |
          mongodump --uri "${{ secrets.MONGODB_URI }}" --archive=backup.gz --gzip
          aws s3 cp backup.gz s3://appfatec-backups/db/$(date +%F).gz
```

3. **Runbook:** Criar `docs/database/disaster-recovery.md` com passo-a-passo de restore.

### Como verificar

Documentação de restore existe e foi testado pelo menos 1x.

---

## 3. Remover índices especulativos

**Por quê:** Índices com baixa seletividade (ex: `{role:1}` com 3 valores) degradam performance de writes sem benefício.

### Evidência

[`User.js:174-177`](../../backend/api/models/User.js#L174-L177) tem:
```javascript
userSchema.index({ cpf: 1 });      // ✓ necessário (login)
userSchema.index({ ra: 1 });       // ✓ necessário (lookup)
userSchema.index({ email: 1 });    // ✓ necessário (lookup)
userSchema.index({ role: 1 });     // ✗ 3 valores, baixa seletividade
```

[`Activity.js:71-74`](../../backend/api/models/Activity.js#L71-L74) tem:
```javascript
activitySchema.index({ student: 1, date: 1 });  // ✓ necessário (query principal)
activitySchema.index({ subject: 1 });           // ? avaliar se é usado
activitySchema.index({ date: 1 });              // ✗ redundante com composto
activitySchema.index({ type: 1 });              // ✗ sem query conhecida (exam/assignment/presentation)
```

### Remediação

Remover `{role:1}`, `Activity.{date:1, type:1}`. Manter apenas índices para query patterns reais.

```javascript
// models/User.js - REMOVER:
// userSchema.index({ role: 1 });

// models/Activity.js - REMOVER:
// activitySchema.index({ date: 1 });
// activitySchema.index({ type: 1 });
// MANTER:
activitySchema.index({ student: 1, date: 1 });
// AVALIAR (apenas se há query por subject):
// activitySchema.index({ subject: 1 });
```

### Como verificar

`db.users.getIndexes()` não retorna índice `role_1`.

---

## 4. Profiler de queries lentas

**Por quê:** Identificar queries que degradam performance em staging/dev.

### Remediação

Ativar debug mode em [`config/database.js`](../../backend/api/config/database.js) apenas em dev/staging:

```javascript
if (process.env.NODE_ENV !== 'production') {
  mongoose.set('debug', (collectionName, method, query, doc, options) => {
    const start = Date.now();
    return () => {
      const ms = Date.now() - start;
      if (ms > 100) {
        console.warn(`[SLOW QUERY ${ms}ms] ${collectionName}.${method}`);
      }
    };
  });
}
```

**Em produção:** Usar MongoDB Atlas Performance Advisor (já incluído no tier pago).

### Como verificar

Ativar em staging → rodar testes → observar logs para queries > 100ms.

---

## 5. Naming conventions

**Por quê:** Evitar confusão entre campos português vs inglês, padrões de nomes.

### Problema

Inconsistência: `materias`, `notas` (português) vs `exam`, `assignment` (inglês). Campo `faltas` raiz duplicado vs `presenca.faltas`.

### Remediação

Criar `docs/database/naming-conventions.md`:

```markdown
# Database Naming Conventions

- **Campos de domínio:** português (alinhado com SIGA/FATEC)
  - `materias`, `notas`, `presenca`, `faltas`
  
- **Enums e tipos:** inglês
  - `type: ['exam', 'assignment', 'presentation']`
  - `status: ['scheduled', 'completed', 'missed']`
  
- **Collections:** PascalCase singular
  - `User`, `Course`, `Subject`, `Activity` (não `Users`)
  
- **Timestamps:** camelCase
  - `createdAt`, `updatedAt`, `deletedAt`
  
- **Índices:** nome automático do Mongo
  - `field_1`, `field_1_otherField_1` (não nomes customizados)
```

### Como verificar

Documento existe em `/docs/database/naming-conventions.md` com as 4 seções.

---

## Itens descartados de P2 (justificativa TCC)

| Item | Justificativa |
|------|---|
| Audit Trail genérico | Sem usuários reais, não há compliance LGPD efetiva. Se necessário, simplificar para logs de nota via `GradeHistory` apenas. |
| Soft Delete LGPD-completo | Sem usuários reais, sem direito ao esquecimento efetivo. Deletar dados é seguro em contexto TCC. |
| Encryption de CPF | Escopo TCC aceita CPF em plaintext. Segurança de transporte via HTTPS é suficiente. Decisão exigiria análise jurídica. |
| Validador presença (faltas ≤ aulasTotais) | Veja decisão autonoma abaixo. |

### Decisão autônoma: Validador presença (P2 item #4 original)

**Original:** Mongoose `pre('validate')` em subdoc não roda. Proposta era usar `pre('save')` no parent.

**Decisão:** **DESCARTAR** — Justificativa:
- Em TCC, controle de presença é manual (admin registra via formulário).
- Data integrity rígida (faltas ≤ aulasTotais) adiciona complexidade de validação em updates parcelados.
- Se necessário validar, fazer no **controller** antes de save (mais simples, mais claro).

Se implementar no futuro: usar validador no controller, não em schema hook.

---

## P3 — Futuro condicional

### Refactor `materias` embedded → coleção `Enrollment`

**Gatilho:** Apenas se um destes cenários ocorrer:
- > 50 alunos com > 20 updates de nota/dia (contention em document writes)
- Payload de `GET /api/student` > 500KB

**Direção:** Criar coleção `Enrollment { student, subject, semestre, notas, presenca }` com índice `{student, semestre}`.

---

## Checklist de saída do P2

- [ ] Paginação implementada em `/api/admin/students`, `/api/admin/subjects`, `/api/admin/courses`.
- [ ] Backup Atlas testado 1x; restore runbook documentado.
- [ ] Índices especulativos `{role:1}`, `Activity.{date:1, type:1}` removidos.
- [ ] Profiler de slow queries ativado em dev/staging.
- [ ] `docs/database/naming-conventions.md` criado e documentado.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
**Referências:** [backend/api/models/](../../backend/api/models/), [backend/api/config/database.js](../../backend/api/config/database.js)
