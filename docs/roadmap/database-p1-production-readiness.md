# Roadmap DB — P1: Integridade de Dados (TCC)

**Escopo:** Backend — integridade referencial, performance, operação
**Origem:** [database-maturity.md](./database-maturity.md)

Dividido em **P1-critical** (antes do launch) e **P1-polish** (após P1-critical).

---

---

## P1-critical

### 1. Transações multi-document

**Por quê:** Operações que escrevem em 2+ collections (ex: criar Activity + atualizar User.materias) precisam ser atômicas.

**Requer:** MongoDB replica set (Atlas tem; Docker Compose local precisa configuração adicional).

### Evidência

[`activityController.js`](../../backend/api/controllers/activityController.js) cria Activity e pode modificar `User.materias` em operações separadas. Falha entre eles deixa dados inconsistentes.

### Remediação

Aplicar transações em controllers que escrevem em 2+ collections:

```javascript
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    const activity = new Activity({ ... });
    await activity.save({ session });

    const student = await User.findById(req.user.id).session(session);
    student.materias.push(...);
    await student.save({ session });
  });
} finally {
  session.endSession();
}
```

Mínimo:
- `activityController.create`
- Qualquer rota que modifica Course.materias + User.materias

### Como verificar

Forçar erro no meio da transação → verificar que nenhum doc foi persistido (rollback automático).

---

### 2. Strategy doc de deploy/rollback de migrations

**Por quê:** Apoiar tomada de decisão em produção (ex: "como reverter uma alteração de schema?").

**Escopo:** Conceitual — descrever abordagem sem implementar ferramentas ainda.

### Remediação

Criar `docs/database/migration-strategy.md` com cobertura de:

1. **Quando migrações rodam:** startup do container vs manual antes de deploy
2. **Como reverter:** rollback é testado? Qual é o plano se deu ruim?
3. **Validação pré/pós:** como saber que a migração completou com sucesso?
4. **Quem monitora:** team communication se falhar
5. **Backup:** snapshot Atlas antes de executar

**Exemplo mínimo para TCC:**
```markdown
# Migration Strategy

Migrações rodam no startup do container via `npm run migrate:up`.

Rollback manual: `npm run migrate:down` em ambiente de staging primeiro.

Checkpoint: após migração, validar contagem de docs e campos.
```

### Como verificar

Documento existe em `/docs/database/migration-strategy.md` com as 5 seções acima.

---

### 3. Índices para query patterns reais

**Por quê:** Collection scans em produção causam latência.

### Evidência

Queries comuns sem índices:
- `GET /api/admin/students?course=...` (busca por curso)
- `GET /api/subjects?semester=...` (busca por semestre)

### Remediação

Adicionar índices baseados em query patterns:

```javascript
// models/User.js
userSchema.index({ curso: 1 });  // para GET /api/admin/students?course=X

// models/Subject.js
subjectSchema.index({ semestre: 1 });  // para GET /api/subjects?semester=X
```

**Importante:** Não adicionar em produção sem migration tool — indexação em colação grande bloqueia writes.

### Como verificar

`db.users.find({ curso: ObjectId(...) }).explain()` deve retornar `IXSCAN`, não `COLLSCAN`.

---

## P1-polish (após P1-critical)

### 4. Matrícula com `status` e `dataMatricula`

**Por quê:** Rastrear histórico e estado atual de matrícula (ativo, concluído, reprovado).

### Remediação

Adicionar a `materiaMatriculadaSchema`:

```javascript
dataMatricula: { type: Date, default: Date.now, required: true },
dataConclusao: { type: Date },
status: {
  type: String,
  enum: ['ativo', 'concluído', 'reprovado', 'desistido'],
  default: 'ativo',
  required: true
},
```

Migração: definir `status: 'ativo'` e `dataMatricula: new Date()` em docs existentes.

### Como verificar

`db.users.findOne()` — cada item de `materias[]` tem ambos os campos.

---

### 5. Connection pooling tuning + retry

**Por quê:** Evitar saturação de pool e reconectar após falhas de rede.

### Remediação

Configurar em [`config/database.js`](../../backend/api/config/database.js):

```javascript
const connectDB = async () => {
  const maxRetries = 5;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        maxPoolSize: 50,
        minPoolSize: 10,
        maxIdleTimeMS: 45000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      console.log('MongoDB connected');
      return;
    } catch (err) {
      console.error(`Connection attempt ${attempt}/${maxRetries} failed`);
      if (attempt === maxRetries) throw err;
      await new Promise(r => setTimeout(r, 5000 * attempt));
    }
  }
};
```

### Como verificar

Derrubar MongoDB local → app tenta reconectar automaticamente sem restart.

---

### 6. `progressoCurso` calculado on-the-fly

**Por quê:** Campo `progressoCurso` está sempre 0 em User schema. Não há lógica que o atualiza.

**Decisão:** Remover campo, calcular no `studentController` como já feito com `averageGrade`.

### Remediação

Em [`studentController.js`](../../backend/api/controllers/studentController.js):

```javascript
const materiasCompletas = student.materias.filter(m =>
  m.notas?.P1 != null && m.notas?.P2 != null && m.notas?.P3 != null
).length;
const progressoCurso = student.materias.length > 0
  ? Math.round((materiasCompletas / student.materias.length) * 100)
  : 0;
```

Remover campo do schema via migração (derivado, nunca armazenar).

### Como verificar

`GET /api/student` retorna `progressoCurso` calculado dinamicamente.

---

## Itens descartados de P1 (justificativa TCC)

| Item | Justificativa |
|------|---|
| Cascade delete em Subject/Course | Em volume TCC (~30 disciplinas), toleramos dados órfãos em dev/staging. Implementar via soft-delete se necessário. |
| N+1 optimization com $lookup | ~200ms de melhoria não justifica refactor em scope demonstrativo. Usar batch queries (3 queries em vez de 26) se problema aparecer. |
| AttendanceRecord como collection separada | Embedded array `User.materias.presenca` é suficiente para ~20-30 aulas/semestre. Não há granularidade necessária no TCC. |

---

## Checklist de saída do P1

### P1-critical
- [ ] Transações em controllers que escrevem em 2+ collections.
- [ ] Documento `docs/database/migration-strategy.md` criado com 5 seções.
- [ ] Índices `{curso:1}`, `{semestre:1}` adicionados aos schemas.

### P1-polish
- [ ] `status` e `dataMatricula` adicionados a `User.materias[]`.
- [ ] Connection pool configurado com `maxPoolSize: 50`, `minPoolSize: 10`.
- [ ] `progressoCurso` calculado on-the-fly em `studentController`.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
**Referências:** [backend/api/controllers/](../../backend/api/controllers/), [backend/api/models/](../../backend/api/models/), [backend/api/config/database.js](../../backend/api/config/database.js)
