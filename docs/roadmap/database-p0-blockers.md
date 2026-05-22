# Roadmap DB — P0: Bloqueadores de Produção

**Escopo:** Backend — segurança crítica
**Origem:** [database-maturity.md](./database-maturity.md)
**Esforço total:** ~10h (2-3 dias de dev)

P0 = **não negociável**. Nenhum deploy de produção sem todos resolvidos.

---

## 1. Rotas CRUD expostas sem JWT

**Esforço:** 2h
**Risco:** Crítico — qualquer requisição anônima cria/deleta alunos, cursos e disciplinas.

### Evidência

Rotas administrativas em [backend/api/routes/](../../backend/api/routes/) montam controllers de mutação sem o middleware `auth`. Verificar:

- `POST /api/student`, `PUT /api/student/:id`, `DELETE /api/student/:id`
- `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id`
- `POST /api/subjects`, `PUT /api/subjects/:id`, `DELETE /api/subjects/:id`

### Remediação

Aplicar [`middlewares/auth.js`](../../backend/api/middlewares/auth.js) em todas as rotas de mutação e introduzir middleware `requireRole('admin')` para operações administrativas.

```javascript
// routes/courseRoutes.js
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/requireRole');

router.get('/', auth, courseController.list);
router.post('/', auth, requireRole('admin'), courseController.create);
router.put('/:id', auth, requireRole('admin'), courseController.update);
router.delete('/:id', auth, requireRole('admin'), courseController.remove);
```

`requireRole.js` (novo):
```javascript
module.exports = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ message: 'Acesso negado' });
  }
  next();
};
```

### Verificação

- Teste de integração: requisição sem `Authorization` → 401.
- Requisição com JWT de `role: 'aluno'` em rota admin → 403.

---

## 2. Sem validação de Foreign Keys

**Esforço:** 4h
**Risco:** Médio-alto — órfãos garantidos, `populate()` falha silenciosamente.

### Evidência

[Course.js:49-52](../../backend/api/models/Course.js#L49-L52):
```javascript
materias: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Subject',
  required: true  // não valida existência
}]
```

[User.js:120-123](../../backend/api/models/User.js#L120-L123): mesmo padrão para `curso` e `materias.materia`.

`POST /api/courses { materias: ["999999999999999999999999"] }` retorna 201 mesmo sem o Subject existir. Quando `GET /api/student` faz populate, retorna `undefined` e o frontend mostra "Disciplina não encontrada".

### Remediação

**Opção A** (preferida) — validador async no schema:

```javascript
// Course.js
courseSchema.pre('save', async function(next) {
  if (this.isModified('materias')) {
    const found = await mongoose.model('Subject').countDocuments({
      _id: { $in: this.materias }
    });
    if (found !== this.materias.length) {
      throw new Error('Referência inválida em materias');
    }
  }
  next();
});
```

Aplicar análogos em:
- `User.curso` (validar Course)
- `User.materias.materia` (validar Subject)
- `Activity.subject` e `Activity.student` (validar existência)

**Opção B** — validação no controller antes de `save()`. Menos resiliente (escapa em operações batch).

### Verificação

Teste de integração: criar Course com ObjectId inexistente → 400.

---

## 3. Sem rate limit no login

**Esforço:** 1h
**Risco:** Crítico — brute force em ~1000 CPFs leva ~1s.

### Evidência

[authController.js:32-82](../../backend/api/controllers/authController.js#L32-L82) não tem proteção. Cada IP pode enviar 1000+ requisições/segundo.

### Remediação

```bash
cd backend/api && npm install express-rate-limit
```

```javascript
// routes/authRoutes.js
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Muitas tentativas. Tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, authController.login);
```

Considerar também rate limit global mais permissivo (100 req/min) em [server.js](../../backend/api/server.js).

### Verificação

Teste: 6 logins inválidos consecutivos no mesmo IP → 6º retorna 429.

---

## 4. Backdoor CPF

**Esforço:** 30m
**Risco:** Baixo (dev-only) mas precisa sair antes de produção.

### Evidência

[authController.js:39](../../backend/api/controllers/authController.js#L39):
```javascript
if (!cpfValidator.isValidCpf(cpf) && cpf !== "11111111111") {
```

CPF de dígitos repetidos bypassa validação.

### Remediação

Remover a exceção. Se seeds dependem dele, mover lógica para `process.env.NODE_ENV !== 'production'`:

```javascript
const isTestCpf = process.env.NODE_ENV !== 'production' && cpf === '11111111111';
if (!cpfValidator.isValidCpf(cpf) && !isTestCpf) {
  return res.status(400).json({ message: 'Formato de CPF inválido.' });
}
```

Garantir que `NODE_ENV=production` está setado em `app.yaml` e no Docker.

### Verificação

Em ambiente prod, login com CPF `"11111111111"` → 400.

---

## 5. Credenciais versionadas

**Esforço:** 2h
**Risco:** Crítico — acesso total ao banco e a buckets R2 está em git history.

### Evidência

`backend/api/app.yaml` (alterado neste branch — ver `git status`) contém valores de:
- `MONGODB_URI`
- `JWT_SECRET`
- `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`

### Remediação

1. **Rotacionar imediatamente:**
   - Trocar senha do usuário MongoDB Atlas que aparece na URI.
   - Gerar novo `JWT_SECRET` (invalida todas as sessões — comunicar usuários).
   - Revogar e regerar chaves R2 no Cloudflare.

2. **Mover para Secret Manager:**
   - Google App Engine → usar [Secret Manager](https://cloud.google.com/secret-manager).
   - Substituir valores em `app.yaml` por referências (`env_variables: MONGODB_URI: "${SECRET_MONGODB_URI}"`) ou injetar via Cloud Build.

3. **Limpar git history:**
   ```bash
   git filter-repo --path backend/api/app.yaml --invert-paths
   # ou usar BFG Repo-Cleaner
   ```
   Coordenar com o time (force-push reescreve histórico).

4. **Adicionar `app.yaml` ao `.gitignore`** e criar `app.yaml.example` com placeholders.

### Verificação

- `git log --all --full-history -- backend/api/app.yaml` não mostra valores reais.
- Tentativa de uso das credenciais antigas falha (auth rejeitada).

---

---

## 6. Professor como sub-documento não-normalizado

**Esforço:** 6h
**Risco:** Médio-alto — inconsistência de dados garantida a longo prazo.

### Evidência

[Subject.js:44-54](../../backend/api/models/Subject.js#L44-L54):
```javascript
professor: {
  nome: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true }
}
```

Idem em [Course.js:39-47](../../backend/api/models/Course.js#L39-L47) para `coordenador`. Professor é um sub-documento embutido — sem modelo próprio, sem FK, sem integridade referencial. Se o email muda, precisa atualizar N documentos Subject manualmente.

### Remediação

Criar `models/Professor.js`:

```javascript
const professorSchema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email inválido'] },
  cpf: { type: String, unique: true, sparse: true },
  departamento: { type: String,
    enum: ['Computação', 'Eletrônica', 'Mecânica', 'Eletrotécnica', 'Outro'] },
  ativo: { type: Boolean, default: true },
}, { timestamps: true });

professorSchema.index({ email: 1 });
professorSchema.index({ ativo: 1 });
```

Migrar `Subject.professor` e `Course.coordenador` para:
```javascript
professor: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true }
```

Adicionar validador de FK (análogo ao item #2) para garantir que o `Professor` existe.

### Verificação

- `db.subjects.find({}).explain()` — sem sub-documento `professor` embutido.
- Update de email do professor propaga via populate sem tocar Subject.

---

## 7. Campo `faltas` duplicado em `User.materias`

**Esforço:** 2h (schema) + migração (ver [P1 #4](./database-p1-production-readiness.md#4-estratégia-de-migrations))
**Risco:** Médio — duas "fontes da verdade" para o mesmo dado.

### Evidência

[User.js:70-78](../../backend/api/models/User.js#L70-L78):
```javascript
faltas: { type: Number, min: 0, default: 0 },       // campo raiz (morto)
presenca: {
  aulasTotais: { type: Number, required: true },
  faltas: { type: Number, default: 0, required: true } // campo real
}
```

`studentController.js` lê `presenca.faltas`; o campo raiz nunca é atualizado, mas ocupa espaço e confunde. Identificado também em P1 #4 como primeira migração candidata.

### Remediação

1. Remover declaração de `faltas` raiz do `materiaMatriculadaSchema`.
2. Criar migração `migrate-mongo` para limpar docs existentes (ver [P1 #4](./database-p1-production-readiness.md#4-estratégia-de-migrations)).

### Verificação

`db.users.findOne({ 'materias.faltas': { $exists: true } })` → null (nenhum doc com o campo raiz).

---

## 8. Activity sem status, nota e prazo

**Esforço:** 4h
**Risco:** Médio — frontend não consegue rastrear conclusão nem integrar com notas.

### Evidência

[Activity.js](../../backend/api/models/Activity.js) não tem campos de:
- status (`scheduled`, `completed`, `missed`, `cancelled`)
- nota obtida na atividade
- data de prazo (`dueDate`) distinta da data agendada

### Remediação

Adicionar ao schema existente:

```javascript
// Activity.js
dueDate: { type: Date },          // prazo de entrega (assignments/projects)
completedDate: { type: Date },
status: {
  type: String,
  enum: ['scheduled', 'completed', 'missed', 'cancelled', 'postponed'],
  default: 'scheduled'
},
grade: { type: Number, min: 0, max: 10 },
weight: { type: Number, min: 0, max: 1, default: 1 },
```

Adicionar índice:
```javascript
activitySchema.index({ student: 1, status: 1, date: 1 });
```

### Verificação

Criar Activity via API, atualizar status para `completed` com nota → retorna corretamente em `GET /api/activities`.

---

## Checklist de saída do P0

- [ ] Middleware `auth` + `requireRole('admin')` aplicado em todas as rotas de mutação.
- [ ] Validador `pre('save')` em Course, User e Activity para FKs.
- [ ] `express-rate-limit` em `/api/auth/login` (5 req / 15min / IP).
- [ ] Backdoor CPF removido ou gated por `NODE_ENV`.
- [ ] Segredos rotacionados, `app.yaml` fora do git, history limpo.
- [ ] Model `Professor` criado e `Subject.professor` / `Course.coordenador` migrados para FK.
- [ ] Campo `faltas` raiz removido de `User.materias` via migração.
- [ ] Activity schema enriquecido com `status`, `grade`, `dueDate`.
- [ ] Testes de integração cobrindo cada item acima.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
