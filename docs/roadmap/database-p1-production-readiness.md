# Roadmap DB — P1: Pré-Produção

**Escopo:** Backend — integridade, performance e operação
**Origem:** [database-maturity.md](./database-maturity.md)
**Esforço total:** ~24h (1-2 semanas)

P1 = **pelo menos 80% concluído** antes de produção. Itens restantes precisam de mitigação documentada.

---

## 1. Cascade delete

**Esforço:** 4h

### Problema

Sem hooks `pre('deleteOne')` em `Subject` ou `Course`. Cenário real:

1. Admin deleta `Subject "Cálculo"` (ID: `123`).
2. `Course.ADS.materias` ainda contém `123`.
3. `User.aluno.materias` ainda contém `{ materia: 123, notas, presenca }`.
4. `Activity` com `subject: 123` permanece.
5. `GET /api/student` → `populate` falha, frontend trava.

### Remediação

```javascript
// models/Subject.js
subjectSchema.pre(['deleteOne', 'findOneAndDelete'], { document: false, query: true }, async function(next) {
  const subject = await this.model.findOne(this.getQuery());
  if (!subject) return next();

  await Promise.all([
    mongoose.model('Course').updateMany(
      { materias: subject._id },
      { $pull: { materias: subject._id } }
    ),
    mongoose.model('User').updateMany(
      { 'materias.materia': subject._id },
      { $pull: { materias: { materia: subject._id } } }
    ),
    mongoose.model('Activity').deleteMany({ subject: subject._id })
  ]);

  next();
});
```

Análogo em `Course.js` para limpar `User.curso`. Avaliar se delete de `User` deve cascadear para `Activity` (provavelmente sim).

### Verificação

Teste de integração: criar Subject referenciado em Course e User, deletar Subject, verificar que arrays foram limpos.

---

## 2. Eliminar N+1 com `$lookup`

**Esforço:** 6h
**Ganho esperado:** -80% latência em `GET /api/student`.

### Problema

[studentController.js:72-75](../../backend/api/controllers/studentController.js#L72-L75):
```javascript
const student = await User.findById(req.user.id)
  .populate('curso')
  .populate('materias.materia');
```

Com 24 matérias: ~26 queries (1 User + 1 Course + 24 Subject).

### Remediação

Migrar para agregação:

```javascript
const [student] = await User.aggregate([
  { $match: { _id: new mongoose.Types.ObjectId(req.user.id) } },
  { $lookup: {
      from: 'courses',
      localField: 'curso',
      foreignField: '_id',
      as: 'curso'
  }},
  { $unwind: { path: '$curso', preserveNullAndEmptyArrays: true } },
  { $lookup: {
      from: 'subjects',
      localField: 'materias.materia',
      foreignField: '_id',
      as: 'subjectDocs'
  }},
  { $project: { senha: 0, cpf: 0 } }
]);

// merge subjectDocs em materias[].materia no JS
```

Alternativa mais simples (3 queries):
```javascript
const student = await User.findById(req.user.id).lean();
const [course, subjects] = await Promise.all([
  Course.findById(student.curso).lean(),
  Subject.find({ _id: { $in: student.materias.map(m => m.materia) } }).lean()
]);
const subjectMap = new Map(subjects.map(s => [s._id.toString(), s]));
student.materias.forEach(m => { m.materia = subjectMap.get(m.materia.toString()); });
student.curso = course;
```

### Verificação

Benchmark com `console.time()` antes/depois. Profiler mostra queries em [P2 #8](./database-p2-hardening.md#8-profiler-de-queries-lentas).

---

## 3. Transações multi-document

**Esforço:** 3h

### Problema

[activityController.js:84-93](../../backend/api/controllers/activityController.js#L84-L93) cria Activity e pode atualizar `User.materias` em outro `save()`. Falha entre eles deixa inconsistência.

Requer **MongoDB replica set** (Atlas tem por padrão; Docker Compose local precisa configurar).

### Remediação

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

Aplicar em todo controller que faz writes em 2+ collections:
- `activityController.create`
- Qualquer endpoint que mexa em Course.materias + User.materias

### Verificação

Forçar erro no meio (mock + throw) e verificar que nenhum doc foi persistido.

---

## 4. Estratégia de migrations

**Esforço:** 8h

### Problema

Zero arquivo de migração. Alterações de schema (remover campo `faltas` morto, adicionar índices em 100k+ docs, evoluir validações) exigem scripts manuais sem rollback.

### Remediação

```bash
cd backend/api && npm install migrate-mongo
npx migrate-mongo init
```

Configurar `migrate-mongo-config.js` para ler `MONGODB_URI` do `.env`.

**Primeira migração** — remover campo morto `materiaMatriculada.faltas` ([User.js:70](../../backend/api/models/User.js#L70)):

```javascript
// migrations/20260521000000-remove-dead-faltas-field.js
module.exports = {
  async up(db) {
    await db.collection('users').updateMany(
      { 'materias.faltas': { $exists: true } },
      { $unset: { 'materias.$[].faltas': '' } }
    );
  },
  async down(db) {
    await db.collection('users').updateMany(
      {},
      { $set: { 'materias.$[].faltas': 0 } }
    );
  }
};
```

Adicionar scripts em `package.json`:
```json
"migrate:up": "migrate-mongo up",
"migrate:down": "migrate-mongo down",
"migrate:status": "migrate-mongo status"
```

Integrar `migrate:up` no startup do container (Docker Compose) ou em CI/CD pré-deploy.

### Verificação

- `npm run migrate:status` lista migrações aplicadas.
- Rollback (`migrate:down`) restaura estado anterior em ambiente de teste.

---

## 5. Connection pooling e retry

**Esforço:** 2h

### Problema

[config/database.js:19-22](../../backend/api/config/database.js#L19-L22) usa defaults do Mongoose (`maxPoolSize: 10`). Sob 100+ requisições concorrentes, pool satura. Sem retry — primeiro erro de conexão derruba o app.

### Remediação

```javascript
// config/database.js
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
      console.error(`Connection attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt === maxRetries) throw err;
      await new Promise(r => setTimeout(r, 5000 * attempt));
    }
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected — Mongoose tentará reconectar automaticamente');
});
```

Remover flags deprecadas `useNewUrlParser` e `useUnifiedTopology` (default em Mongoose 6+).

### Verificação

Derrubar e religar MongoDB local; app deve reconectar sem restart.

---

## 6. Índices faltantes

**Esforço:** 1h

### Problema

Queries reais fazem collection scan.

### Remediação

```javascript
// models/User.js
userSchema.index({ curso: 1 });  // getAllStudents filtros por curso

// models/Subject.js
subjectSchema.index({ semestre: 1 });  // listagens por semestre
```

Não adicionar em produção sem `migrate-mongo` ([#4](#4-estratégia-de-migrations)) — criação de índice em coleção grande trava writes.

Avaliar também índice em `Activity.subject` apenas se houver query "todas as atividades de uma disciplina" — caso contrário, manter removido (ver [P2 #6](./database-p2-hardening.md#6-remover-índices-especulativos)).

### Verificação

`db.users.find({ curso: ObjectId(...) }).explain()` deve mostrar `IXSCAN`, não `COLLSCAN`.

---

---

## 7. Matrícula sem status e sem data de matrícula

**Esforço:** 4h (schema) + migração

### Problema

`User.materias[]` (sub-documento `materiaMatriculadaSchema`) não tem:
- `status` da matrícula: ativo, concluído, reprovado, desistido
- `dataMatricula` — impossível saber quando o aluno entrou na disciplina
- Histórico de tentativas (aluno reprovado e refazendo a disciplina aparece igual ao que nunca cursou)

### Remediação

Adicionar a `materiaMatriculadaSchema` em [User.js](../../backend/api/models/User.js):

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

Criar migração para definir `status: 'ativo'` e `dataMatricula: new Date()` em todos os sub-docs existentes.

### Verificação

`db.users.findOne()` — cada item de `materias` tem `status` e `dataMatricula`. Frontend consegue filtrar por histórico vs. semestre ativo.

---

## 8. Presença sem granularidade por aula

**Esforço:** 6h (novo model) + refactor de controllers

### Problema

[User.js:75-78](../../backend/api/models/User.js#L75-L78) armazena apenas contadores:
```javascript
presenca: { aulasTotais: Number, faltas: Number }
```

Impossível responder: "Em quais datas o aluno faltou?", "Essa falta foi justificada?", "Quem registrou?".

### Remediação

Criar `models/AttendanceRecord.js`:

```javascript
const attendanceRecordSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  classDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['present', 'absent', 'justified_absent', 'late'],
    default: 'absent'
  },
  justification: { type: String, trim: true },
  registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  registeredAt: { type: Date, default: Date.now }
}, { timestamps: false });

attendanceRecordSchema.index({ student: 1, subject: 1, classDate: 1 }, { unique: true });
attendanceRecordSchema.index({ student: 1, classDate: -1 });
```

Manter contadores em `User.materias.presenca` como cache calculado, atualizados via hook `post('save')` em `AttendanceRecord`.

### Verificação

Criar registro de presença para uma aula → `User.materias.presenca.faltas` incrementa automaticamente.

---

## Checklist de saída do P1

- [ ] Cascade delete em Subject, Course (e User → Activity, se decidido).
- [ ] `studentController.getStudent` reescrito com agregação ou batch lookup.
- [ ] Transações em controllers que escrevem em 2+ collections.
- [ ] `migrate-mongo` instalado; primeira migração aplicada em staging.
- [ ] Pool/retry configurado em `database.js`.
- [ ] Índices `{curso}`, `{semestre}` criados via migração.
- [ ] `status` e `dataMatricula` adicionados a `User.materias[]` com migração.
- [ ] Model `AttendanceRecord` criado e controllers de presença refatorados.
- [ ] Testes de integração para cada item.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
