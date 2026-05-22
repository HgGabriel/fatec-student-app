# Roadmap DB — P2: Hardening e Conformidade

**Escopo:** Backend — observabilidade, conformidade, qualidade
**Origem:** [database-maturity.md](./database-maturity.md)
**Esforço total:** ~32h (pode entrar pós-launch com plano)

P2/P3 = melhorias importantes mas não bloqueiam launch inicial. Cada item deve ter responsável atribuído e prazo no quarter pós-launch.

---

## 0. Histórico de notas (GradeHistory)

**Esforço:** 8h
**Justificativa:** Auditoria acadêmica — saber quem lançou ou corrigiu uma nota, quando e por quê.

### Remediação

Criar `models/GradeHistory.js`:

```javascript
const gradeHistorySchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
  gradeBefore: { type: Number },
  gradeAfter: { type: Number, required: true },
  registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: {
    type: String,
    enum: ['initial_entry', 'correction', 'appeal', 'system_adjustment'],
    default: 'initial_entry'
  },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now, immutable: true }
}, { timestamps: false });

gradeHistorySchema.index({ student: 1, subject: 1 });
gradeHistorySchema.index({ createdAt: -1 });
// TTL: manter por 5 anos (prazo típico LGPD para dados acadêmicos)
gradeHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 * 5 });
```

Criar registro automaticamente nos controllers que atualizam `User.materias.notas`.

### Verificação

Atualizar nota P1 de um aluno → `GradeHistory` registra `gradeBefore`, `gradeAfter` e `registeredBy`.

---

## 1. Audit Trail

**Esforço:** 8h
**Justificativa:** Conformidade LGPD + investigação de incidentes (quem alterou qual nota e quando).

### Remediação

Criar model `AuditLog`:

```javascript
// models/AuditLog.js
const auditLogSchema = new mongoose.Schema({
  model: { type: String, required: true, index: true },
  operation: { type: String, enum: ['create', 'update', 'delete'], required: true },
  documentId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  before: mongoose.Schema.Types.Mixed,
  after: mongoose.Schema.Types.Mixed,
  timestamp: { type: Date, default: Date.now, index: true }
});
```

Middleware genérico:
```javascript
// middlewares/audit.js
module.exports = (model) => ({
  async logUpdate(before, after, userId) {
    await AuditLog.create({ model, operation: 'update', documentId: after._id, userId, before, after });
  }
});
```

Aplicar em controllers que mutam `User.materias.notas` e `User.materias.presenca` (impacto acadêmico direto).

Configurar TTL no índice de timestamp para reter ~2 anos (LGPD recomenda):
```javascript
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 730 });
```

---

## 2. Paginação

**Esforço:** 4h

### Problema

[studentController.js:176-188](../../backend/api/controllers/studentController.js#L176-L188) `getAllStudents()` retorna todos os alunos. Em 10k registros: ~5MB de JSON, timeout em clients fracos.

### Remediação

```javascript
exports.getAllStudents = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 20);
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    User.find({ role: 'aluno' })
      .select('-senha -cpf')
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

Aplicar análogo em `getAllSubjects`, `getAllCourses`.

---

## 3. Soft delete

**Esforço:** 6h
**Justificativa:** LGPD (direito ao esquecimento com período de carência) + recuperação de exclusões acidentais.

### Remediação

```javascript
// Plugin reutilizável: plugins/softDelete.js
module.exports = function softDeletePlugin(schema) {
  schema.add({ deletedAt: { type: Date, default: null, index: true } });

  schema.query.active = function() { return this.where({ deletedAt: null }); };
  schema.query.deleted = function() { return this.where({ deletedAt: { $ne: null } }); };

  schema.methods.softDelete = function() {
    this.deletedAt = new Date();
    return this.save();
  };
};

// Aplicar
userSchema.plugin(softDeletePlugin);
```

Migrar controllers para usar `.active()` por padrão. `findById` ainda retorna deletados — usar `findOne({ _id, deletedAt: null })`.

---

## 4. Validador de presença

**Esforço:** 2h

### Problema

[User.js](../../backend/api/models/User.js) permite `presenca.faltas > presenca.aulasTotais` — impossível na realidade.

### Remediação

```javascript
// User.js dentro de materiaMatriculadaSchema
presenca: {
  aulasTotais: { type: Number, required: true, min: 0 },
  faltas: { type: Number, default: 0, required: true, min: 0 }
},
// Validador no nível do subdoc
materiaMatriculadaSchema.pre('validate', function(next) {
  if (this.presenca.faltas > this.presenca.aulasTotais) {
    return next(new Error('Faltas não pode exceder aulasTotais'));
  }
  next();
});
```

---

## 5. Backup e restore

**Esforço:** 4h

### Remediação

MongoDB Atlas (tier pago) já oferece backup contínuo. Garantir:

1. **Verificação periódica** — restaurar snapshot em ambiente de staging mensalmente.
2. **Backup adicional para S3/R2** via GitHub Actions:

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

3. **Runbook de restore** em `docs/ops/disaster-recovery.md` (criar).

---

## 6. Remover índices especulativos

**Esforço:** 30m

### Problema

[User.js:174-177](../../backend/api/models/User.js#L174-L177) tem `{ role: 1 }` — só 3 valores, baixa seletividade, custo de write inútil.

[Activity.js:71-74](../../backend/api/models/Activity.js#L71-L74) tem `{ date: 1 }` (redundante com composto `{student, date}`) e `{ type: 1 }` (sem query conhecida).

### Remediação

Via migração:
```javascript
async up(db) {
  await db.collection('users').dropIndex('role_1');
  await db.collection('activities').dropIndex('date_1');
  await db.collection('activities').dropIndex('type_1');
}
```

Remover declarações dos models.

---

## 7. `progressoCurso` nunca atualizado

**Esforço:** 2h

### Problema

[User.js:128-132](../../backend/api/models/User.js#L128-L132) tem `progressoCurso` com default `0`, mas nada no código atualiza. Frontend sempre mostra 0%.

### Remediação

**Calcular on-the-fly** em [studentController.js](../../backend/api/controllers/studentController.js) (como já é feito com `averageGrade`):

```javascript
const materiasCompletas = student.materias.filter(m =>
  m.notas?.P1 != null && m.notas?.P2 != null && m.notas?.P3 != null
).length;
const progressoCurso = student.materias.length > 0
  ? Math.round((materiasCompletas / student.materias.length) * 100)
  : 0;
```

Remover campo `progressoCurso` do schema via migração (não armazenar derivados).

---

## 8. Profiler de queries lentas

**Esforço:** 1h

### Remediação

Em [config/database.js](../../backend/api/config/database.js), apenas em dev/staging:

```javascript
if (process.env.NODE_ENV !== 'production') {
  mongoose.set('debug', (collectionName, method, query, doc, options) => {
    const start = Date.now();
    return () => {
      const ms = Date.now() - start;
      if (ms > 100) console.warn(`[SLOW QUERY ${ms}ms] ${collectionName}.${method}`, query);
    };
  });
}
```

Em produção, usar MongoDB Atlas Performance Advisor (já incluso no tier).

---

## 9. Naming conventions

**Esforço:** 2h

### Problema

Inconsistência: campos em português (`materias`, `notas`) vs enums em inglês (`exam`, `assignment`), `faltas` raiz vs `presenca.faltas`.

### Remediação

Criar [docs/conventions/database.md](../conventions/database.md) (link a partir daqui quando criado):

- Campos de domínio: português (alinhado com SIGA/FATEC).
- Enums e tipos técnicos: inglês.
- Collections: PascalCase singular (`User`, não `Users`).
- Índices: nome auto do Mongo (`field_1`).
- Timestamps: `createdAt`, `updatedAt` (camelCase).

---

## 10. Encryption de PII (futuro)

**Esforço:** 8h
**Prioridade:** P3 — apenas se análise LGPD indicar necessidade.

### Notas

- CPF é PII regulado. Hoje em plaintext.
- Considerar [MongoDB Client-Side Field Level Encryption (CSFLE)](https://www.mongodb.com/docs/manual/core/csfle/) em vez de encryption custom em hooks (não quebra queries por igualdade com Deterministic Encryption).
- Decisão exige consulta jurídica — não implementar especulativamente.

---

## 11. Refactor `materias` embedded (futuro)

**Esforço:** Significativo (refactor de modelo principal)
**Prioridade:** P3 — apenas se um destes gatilhos for atingido.

### Gatilhos

- Média de `User.materias.length` > 50 (histórico longo).
- Updates em notas > 20/dia/aluno (contention em document writes).
- Payload `GET /api/student` > 500KB.

### Direção (quando ocorrer)

Migrar para coleção `Enrollment`:
```javascript
{ student: ObjectId, subject: ObjectId, semestre: Number, notas, presenca }
```

Indexar `{ student: 1, semestre: -1 }` para queries do dashboard. Manter `User` magro.

---

## Checklist de saída do P2

- [ ] `GradeHistory` model criado e hooks em controllers de nota implementados.
- [ ] AuditLog genérico implementado para mudanças em notas/presença.
- [ ] Paginação em todas as listagens admin.
- [ ] Soft delete via plugin reutilizável.
- [ ] Validador `faltas ≤ aulasTotais`.
- [ ] Pipeline de backup + runbook de restore documentado.
- [ ] Índices especulativos removidos via migração.
- [ ] `progressoCurso` calculado on-the-fly (campo removido do schema).
- [ ] Profiler de slow queries em dev/staging.
- [ ] `docs/conventions/database.md` criado.
- [ ] P3 (encryption, refactor de materias) com decisão registrada (fazer/adiar/descartar).

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
