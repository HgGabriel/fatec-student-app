# Roadmap DB — P0: Bloqueadores de Segurança (TCC)

**Escopo:** Backend — segurança crítica
**Origem:** [database-maturity.md](./database-maturity.md)

P0 = **não negociável para demo/apresentação**. Resolvem riscos de segurança que podem corromper dados acadêmicos.

---

## 1. Rotas CRUD expostas sem JWT

**Risco:** Crítico — qualquer requisição anônima cria/deleta alunos, cursos e disciplinas.

### Evidência

[`studentRoutes.js:10-20`](../../backend/api/routes/studentRoutes.js#L10-L20) expõe operações CRUD sem o middleware `auth`:

```javascript
router.get("/all", studentController.getAllStudents);        // linha 11, sem auth
router.post("/", studentController.createStudent);           // linha 14, sem auth
router.put("/:id", studentController.updateStudent);         // linha 17, sem auth
router.delete("/:id", studentController.deleteStudent);      // linha 20, sem auth
```

Análogo em `courseRoutes.js` e `subjectRoutes.js`.

### Remediação

Aplicar middleware `auth` do [`middlewares/auth.js`](../../backend/api/middlewares/auth.js) em todas as rotas de mutação (POST, PUT, DELETE). **Escopo TCC:** apenas autenticação de JWT, sem granulação de `role` ainda.

```javascript
// routes/studentRoutes.js
const auth = require("../middlewares/auth");

router.get("/", auth, studentController.getStudentData);    // já tem auth ✓
router.get("/all", auth, studentController.getAllStudents); // adicionar auth
router.post("/", auth, studentController.createStudent);    // adicionar auth
router.put("/:id", auth, studentController.updateStudent);  // adicionar auth
router.delete("/:id", auth, studentController.deleteStudent); // adicionar auth
```

Aplicar mesmo padrão em `courseRoutes.js` e `subjectRoutes.js`.

### Verificação

- Teste: `GET /api/student/all` sem header `Authorization` → 401 Unauthorized.
- Teste: `DELETE /api/student/:id` com JWT válido → 200 (ou 404 se não encontrado).

---

## 2. Sem validação de Foreign Keys

**Risco:** Médio-alto — `populate()` retorna referências inválidas; data integrity não garantida.

### Evidência

[`Course.js:49-52`](../../backend/api/models/Course.js#L49-L52):
```javascript
materias: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Subject',
  required: true  // requer presença, não valida que Subject existe
}]
```

Análogo em [`User.js:120-124`](../../backend/api/models/User.js#L120-L124) para `curso` e `materias[].materia`.

**Cenário:** `POST /api/courses` com ObjectId inexistente em `materias` retorna 201 (created). Quando `GET /api/student` faz `populate()`, retorna `null` ou `undefined` e frontend quebra.

### Remediação

Adicionar validador `pre('save')` no schema para verificar existência de FKs:

```javascript
// models/Course.js
courseSchema.pre('save', async function(next) {
  if (this.isModified('materias')) {
    const found = await mongoose.model('Subject').countDocuments({
      _id: { $in: this.materias }
    });
    if (found !== this.materias.length) {
      return next(new Error('Uma ou mais disciplinas não existem'));
    }
  }
  next();
});
```

Aplicar padrão similar em:
- `User.curso` — validar que Course existe
- `User.materias[].materia` — validar que Subject existe
- `Activity.subject` e `Activity.student` — validar existência

### Verificação

Teste: criar Course com ObjectId inválido em `materias` → retorna 400 Bad Request com mensagem clara.

---

## 3. Sem rate limit no login

**Risco:** Crítico — brute force em ~1000 CPFs leva ~1 segundo.

### Evidência

[`authController.js:32-82`](../../backend/api/controllers/authController.js#L32-L82) não tem proteção contra múltiplas tentativas. Cada IP pode enviar requisições sem limite.

### Remediação

Instalar `express-rate-limit`:
```bash
cd backend/api && npm install express-rate-limit
```

Adicionar middleware em [`routes/authRoutes.js`](../../backend/api/routes/authRoutes.js):
```javascript
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutos
  max: 5,                     // máx 5 tentativas por IP
  message: { message: 'Muitas tentativas. Tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, authController.login);
```

### Verificação

Teste: 6 logins inválidos no mesmo IP → 6º retorna 429 Too Many Requests.

---

## 4. Backdoor CPF

**Risco:** Baixo (dev-only, mas precisa sair antes de apresentação).

### Evidência

[`authController.js:39`](../../backend/api/controllers/authController.js#L39):
```javascript
if (!cpfValidator.isValidCpf(cpf) && cpf !== "11111111111") {
```

CPF `"11111111111"` (dígitos repetidos) bypassa validação de CPF.

### Remediação

Remover a exceção. Se seeds dependem de CPF de teste, gater por `NODE_ENV`:

```javascript
const isTestCpf = process.env.NODE_ENV !== 'production' && cpf === '11111111111';
if (!cpfValidator.isValidCpf(cpf) && !isTestCpf) {
  return res.status(400).json({ message: 'Formato de CPF inválido.' });
}
```

Garantir que `NODE_ENV=production` (ou staging/demo) está setado no Docker e em `app.yaml`.

### Verificação

Em ambiente demo/produção, login com CPF `"11111111111"` → 400 Invalid format.

---

## 5. Credenciais versionadas em git

**Risco:** Crítico — acesso ao MongoDB Atlas e R2 está em git history.

### Evidência

`backend/api/app.yaml` contém (ou continha) valores reais de:
- `MONGODB_URI` (credenciais MongoDB)
- `JWT_SECRET`
- Chaves R2 Cloudflare

### Remediação

1. **Rotacionar segredos imediatamente:**
   - Resetar senha do usuário MongoDB em Atlas.
   - Gerar novo `JWT_SECRET` (sessões existentes são invalidadas).
   - Revogar chaves R2 e gerar novas no Cloudflare.

2. **Remover `app.yaml` do versionamento:**
   ```bash
   git rm --cached backend/api/app.yaml
   echo "backend/api/app.yaml" >> .gitignore
   git add .gitignore && git commit -m "chore: move app.yaml to gitignore"
   ```
   Criar `backend/api/app.yaml.example` com placeholders.

3. **Limpar git history** (opcional, coordene com time):
   ```bash
   git filter-repo --path backend/api/app.yaml --invert-paths
   ```

4. **Para deploy:** Usar Google App Engine Secret Manager ou variáveis de ambiente injetadas em tempo de build.

### Verificação

- `git log --all -- backend/api/app.yaml | grep -i mongodb` retorna nada.
- Tentativas com credenciais antigas são rejeitadas.

---

---

## 6. Professor como sub-documento não-normalizado

**Risco:** Médio-alto — inconsistência de dados garantida em atualizações.

### Evidência

[`Subject.js:44-55`](../../backend/api/models/Subject.js#L44-L55) embutido professor como sub-documento:
```javascript
professor: {
  nome: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true }
}
```

Idem em [`Course.js:39-48`](../../backend/api/models/Course.js#L39-L48) para `coordenador`. Não há model `Professor` — dados são duplicados em N documentos Subject/Course. Se email do professor muda, exige UPDATE de múltiplos docs.

### Remediação

Criar `models/Professor.js`:

```javascript
const professorSchema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  cpf: { type: String, unique: true, sparse: true },
  departamento: { type: String, enum: ['Computação', 'Eletrônica', 'Mecânica'] },
  ativo: { type: Boolean, default: true }
}, { timestamps: true });

professorSchema.index({ email: 1 });
```

Migrar `Subject.professor` para ObjectId ref:
```javascript
professor: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true }
```

Idem para `Course.coordenador`.

### Verificação

- Update de email do professor em coleção Professor propaga automaticamente via populate.
- Sem duplicação de dados.

---

## 7. Campo `faltas` duplicado em `User.materias[]`

**Risco:** Médio — duas fontes da verdade para o mesmo conceito.

### Evidência

[`User.js:70-78`](../../backend/api/models/User.js#L70-L78):
```javascript
faltas: { type: Number, min: 0, default: 0 },       // linha 70-74, campo raiz
presenca: {
  aulasTotais: { type: Number, required: true },
  faltas: { type: Number, default: 0, required: true } // linha 75-78, campo real
}
```

O schema `materiaMatriculada` tem dois campos `faltas` — um na raiz (nunca atualizado) e outro em `presenca` (campo real). Ocupa espaço e confunde lógica de negócio.

### Remediação

Remover declaração de `faltas` raiz do schema `materiaMatriculada`. Todas as operações devem usar `presenca.faltas` exclusivamente.

```javascript
// models/User.js - materiaMatriculadaSchema
// REMOVER:
// faltas: { type: Number, min: 0, default: 0 }

// MANTER:
presenca: {
  aulasTotais: { type: Number, required: true },
  faltas: { type: Number, default: 0, required: true }
}
```

### Verificação

`db.users.findOne()` — nenhum item de `materias` deve ter campo `faltas` na raiz.

---

## 8. Activity sem status, nota e prazo

**Risco:** Médio — frontend não consegue rastrear conclusão ou integrar notas de atividades.

### Evidência

[`Activity.js`](../../backend/api/models/Activity.js) tem apenas:
- `title`, `type`, `date`, `subject`, `student`, `description`

Faltam:
- `status` (agendada, concluída, perdida, cancelada)
- `grade` (nota obtida)
- `dueDate` (prazo de entrega, diferente de `date`)

### Remediação

Adicionar campos ao schema:

```javascript
// models/Activity.js
dueDate: { type: Date },
completedDate: { type: Date },
status: {
  type: String,
  enum: ['scheduled', 'completed', 'missed', 'cancelled'],
  default: 'scheduled'
},
grade: { type: Number, min: 0, max: 10 },
```

Também adicionar índice para queries comuns:
```javascript
activitySchema.index({ student: 1, status: 1 });
```

### Verificação

Criar Activity → atualizar `status: 'completed'` com `grade: 8.5` → verificar que GET /api/activities retorna ambos os campos.

---

## Checklist de saída do P0

- [ ] Middleware `auth` aplicado em POST/PUT/DELETE de student, courses, subjects.
- [ ] Validador `pre('save')` em Course, User, Activity para validação de FKs.
- [ ] `express-rate-limit` instalado e aplicado em `/api/auth/login`.
- [ ] Backdoor CPF removido ou gated por `NODE_ENV !== 'production'`.
- [ ] Segredos rotacionados e `app.yaml` removido do git (`.gitignore` + `.example`).
- [ ] Model `Professor` criado; `Subject.professor` e `Course.coordenador` migrados para ObjectId ref.
- [ ] Campo `faltas` raiz removido de `User.materias[]`.
- [ ] Activity schema enriquecido com `status`, `grade`, `dueDate`.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
**Referências:** [backend/api/models/](../../backend/api/models/), [backend/api/routes/](../../backend/api/routes/), [backend/api/middlewares/auth.js](../../backend/api/middlewares/auth.js)
