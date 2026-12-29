# Roadmap DB — P0: Bloqueadores de Segurança (TCC)

**Escopo:** Backend — segurança crítica
**Origem:** [database-maturity.md](./database-maturity.md)

Os oito itens que precisavam ser resolvidos antes da apresentação foram concluídos. Cada seção diz qual era o problema, como está hoje e onde conferir. O que ainda falta em autorização está no fim.

---

## 1. Rotas CRUD expostas sem JWT

**Era:** qualquer requisição anônima criava e excluía alunos, cursos, disciplinas e admins.

**Hoje:** todas as rotas de `student`, `courses`, `subjects` e `admin` passam por [`auth`](../../backend/api/middlewares/auth.js). Criar, alterar e excluir usuários, e tudo em `/api/admin`, exige também o papel `admin`, conferido no banco por [`requireRole`](../../backend/api/middlewares/requireRole.js).

**Onde conferir:** [`admin.test.js`](../../backend/api/tests/integration/admin.test.js) chama cada rota sem token (401), como aluno e professor (403) e como admin. [`auth-security.test.js`](../../backend/api/tests/integration/auth-security.test.js) cobre o login.

O primeiro admin é criado por script: ver [Primeiro admin](../api/courses-subjects-admin.md#primeiro-admin).

---

## 2. Sem validação de Foreign Keys

**Era:** um curso aceitava disciplinas inexistentes, e o `populate()` devolvia `null` para o app.

**Hoje:** hooks `pre('save')` em [`Course`](../../backend/api/models/Course.js), [`User`](../../backend/api/models/User.js), [`Subject`](../../backend/api/models/Subject.js) e [`Activity`](../../backend/api/models/Activity.js) conferem se os documentos referenciados existem. Referência inválida responde 400.

**Onde conferir:** [`course.test.js`](../../backend/api/tests/integration/course.test.js) e [`activity.test.js`](../../backend/api/tests/integration/activity.test.js).

---

## 3. Sem rate limit no login

**Era:** o login aceitava tentativas sem limite.

**Hoje:** [`authRoutes.js`](../../backend/api/routes/authRoutes.js) aceita 5 tentativas a cada 15 minutos. A contagem é por CPF, e por IP quando o corpo não traz CPF, para não bloquear todos os alunos na mesma rede. A partir da 6ª a resposta é 429.

**Limitação:** o contador fica na memória do processo. Com mais de uma instância, cada uma conta em separado.

**Onde conferir:** [`auth-security.test.js`](../../backend/api/tests/integration/auth-security.test.js).

---

## 4. Backdoor CPF

**Era:** o CPF `11111111111`, usado em testes, pulava a validação de formato em qualquer ambiente.

**Hoje:** a exceção só vale com `NODE_ENV` diferente de `production` ([`authController.js:39`](../../backend/api/controllers/authController.js#L39)). Em produção a resposta é 400, então o ambiente publicado precisa definir `NODE_ENV=production`.

**Onde conferir:** [`auth-security.test.js`](../../backend/api/tests/integration/auth-security.test.js).

---

## 5. Credenciais versionadas em git

**Era:** o `app.yaml` de deploy levava as credenciais para o git.

**Hoje:** `backend/api/app.yaml` está no `.gitignore` e o repositório tem só o [`app.yaml.example`](../../backend/api/app.yaml.example), com placeholders. As credenciais vêm de variáveis de ambiente.

---

## 6. Professor como sub-documento não-normalizado

**Era:** nome e email do professor eram copiados em cada disciplina e curso.

**Hoje:** professor é um `User` com `role: "professor"`. `Subject.professor` e `Course.coordenador` guardam o ObjectId dele. O model `Professor` que existiu no meio do caminho foi removido.

**Onde conferir:** [`professor.test.js`](../../backend/api/tests/integration/professor.test.js). A migração dos dados antigos está em [`migrate-professor-to-user.js`](../../backend/api/scripts/migrate-professor-to-user.js).

---

## 7. Campo `faltas` duplicado em `User.materias[]`

**Era:** cada matrícula tinha `faltas` na raiz, nunca atualizado, e em `presenca`.

**Hoje:** só existe `presenca.faltas` ([`User.js`](../../backend/api/models/User.js)).

---

## 8. Activity sem status, nota e prazo

**Era:** a atividade tinha só título, tipo, data, disciplina, aluno e descrição.

**Hoje:** [`Activity`](../../backend/api/models/Activity.js) tem `status`, `grade`, `dueDate` e data de conclusão. A nota só é aceita com `status: "completed"`.

---

## Checklist de saída do P0

- [x] Middleware `auth` em todas as rotas de student, courses, subjects e admin.
- [x] Papel `admin` exigido em `/api/admin` e em POST/PUT/DELETE de student.
- [x] Validação de FKs em `pre('save')` de Course, User, Subject e Activity.
- [x] `express-rate-limit` aplicado em `/api/auth/login`.
- [x] CPF de teste recusado com `NODE_ENV=production`.
- [x] `app.yaml` fora do git, com `app.yaml.example` no lugar.
- [x] Professor unificado em `User`; `Subject.professor` e `Course.coordenador` como ObjectId.
- [x] Campo `faltas` raiz removido de `User.materias[]`.
- [x] Activity com `status`, `grade` e `dueDate`.

## Em aberto

- [ ] Restringir `GET /api/student/all` e `GET /api/student/:id`: hoje qualquer usuário autenticado lê, e a lista inclui o CPF.
- [ ] Exigir o papel `admin` em `POST /api/courses` e `POST /api/subjects`.
- [ ] Remover `/api/profile/photo`, a rota antiga de foto que ficou sem `auth`. O app usa `/api/upload/avatar`.

---
**Verificado contra:** código em 2026-12-29
**Referências:** [backend/api/models/](../../backend/api/models/), [backend/api/routes/](../../backend/api/routes/), [backend/api/middlewares/](../../backend/api/middlewares/)
