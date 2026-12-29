# API — Courses, Subjects, Admin

**Escopo:** Backend
**Arquivos primários:** [`routes/courseRoutes.js`](../../backend/api/routes/courseRoutes.js), [`routes/subjectRoutes.js`](../../backend/api/routes/subjectRoutes.js), [`routes/adminRoutes.js`](../../backend/api/routes/adminRoutes.js)

## Resumo

Três grupos auxiliares para cursos, disciplinas e usuários admin. Cursos e disciplinas exigem login; as rotas de admin exigem login e o papel `admin`.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/courses/` | JWT | [`getAllCourses`](../../backend/api/controllers/courseController.js#L28) | 200, 401, 500 |
| POST | `/api/courses/` | JWT | [`createCourse`](../../backend/api/controllers/courseController.js#L50) | 201, 400, 401, 500 |
| GET | `/api/subjects/` | JWT | [`getAllSubjects`](../../backend/api/controllers/subjectController.js#L89) | 200, 401, 500 |
| POST | `/api/subjects/` | JWT | [`createSubject`](../../backend/api/controllers/subjectController.js#L24) | 201, 400, 401, 500 |
| POST | `/api/admin/` | JWT + `admin` | [`createAdmin`](../../backend/api/controllers/adminController.js#L24) | 201, 400, 401, 403, 500 |
| DELETE | `/api/admin/` | JWT + `admin` | [`deleteAdmin`](../../backend/api/controllers/adminController.js#L57) | 200, 401, 403, 404, 500 |

Sem token, as rotas de admin respondem 401; com o login de um aluno ou professor, 403. O papel é lido do banco a cada requisição por [`requireRole`](../../backend/api/middlewares/requireRole.js), e não do token, então um admin excluído ou rebaixado perde o acesso na hora.

## Primeiro admin

Num banco vazio não há admin para chamar `POST /api/admin`. O primeiro é criado por quem tem acesso ao banco, com [`scripts/create-admin.js`](../../backend/api/scripts/create-admin.js). Coloque os dados em `backend/api/.env`, que fica fora do git:

```env
ADMIN_NOME=<nome>
ADMIN_CPF=<cpf>
ADMIN_EMAIL=<email>
ADMIN_SENHA=<senha com 8 caracteres ou mais>
```

E rode, em `backend/api`:

```bash
npm run create-admin
```

Apague `ADMIN_SENHA` do arquivo depois. O script aborta sem alterar nada se o CPF ou o email já estiver cadastrado. Os próximos admins são criados pela rota.

## Paginação (PRD 05)

`GET /api/courses/` e `GET /api/subjects/` aceitam query params:

| Param | Default | Min | Max | Sanitização |
|---|---|---|---|---|
| `page` | `1` | `1` | — | `Math.max(1, parseInt(...) \|\| 1)` |
| `limit` | `20` | `1` | `100` | `Math.min(100, Math.max(1, parseInt(...) \|\| 20))` |

Resposta paginada (envelope padrão de [`utils/pagination.js`](../../backend/api/utils/pagination.js)):

```json
{
  "data": [ /* documentos do recurso */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 137,
    "totalPages": 7
  }
}
```

Implementação usa `Promise.all([find().skip().limit().lean(), countDocuments()])`. Sem cursor pagination — apenas offset, suficiente para o volume TCC.

## Request bodies

**`POST /api/courses/`** — todos obrigatórios ([`courseController.js:38-42`](../../backend/api/controllers/courseController.js#L38-L42)):
```json
{ "nome": "...", "codigo": "ADS", "duracao": 6, "descricao": "...", "materias": ["<ObjectId>", ...] }
```

**`POST /api/subjects/`** — todos obrigatórios ([`subjectController.js:23-39`](../../backend/api/controllers/subjectController.js#L23-L39)):
```json
{ "nome": "...", "codigo": "MAT001", "descricao": "...", "cargaHoraria": 80, "professor": "<ObjectId>", "semestre": 1 }
```

**`POST /api/admin/`** — todos obrigatórios ([`adminController.js:27-31`](../../backend/api/controllers/adminController.js#L27-L31)):
```json
{ "nome": "...", "cpf": "12345678909", "senha": "...", "email": "..." }
```

**`DELETE /api/admin/`** — busca por `cpf` no body (não path param), com ou sem pontuação, e só encontra usuários com `role: "admin"`:
```json
{ "cpf": "12345678909" }
```

## Invariantes e decisões

- **`Course.codigo`, `Subject.codigo`, `User.cpf` são únicos.** POST retorna 400 com mensagem específica se já existir (`"Curso já existe."`, etc.).
- **`createAdmin` reutiliza model `User`** ([`adminController.js:41-47`](../../backend/api/controllers/adminController.js#L41-L47)) — admins não são uma collection separada, são `User` com `role: "admin"`. Ver [database/user.md](../database/user.md).
- **`getAllCourses` faz `populate('materias')`** ([`courseController.js:29`](../../backend/api/controllers/courseController.js#L29)) — útil para listagem rica, custo extra por listagem.

## Pegadinhas conhecidas

- **Resposta de listagem mudou de array para envelope `{data, pagination}` (PRD 05).** Clientes legados que tratavam o corpo como array direto quebram. O `api-tester/` já faz fallback (`r.data ?? r`).
- **`POST` de cursos e disciplinas não confere o papel.** Qualquer usuário autenticado, inclusive aluno, consegue criar.
- **Nada impede excluir o último admin.** Se acontecer, crie outro com `npm run create-admin`.
- **`createCourse` exige `materias` no body**, um array de ObjectIds de disciplinas. Se alguma não existir, a resposta é 400.
- **Sem PUT/DELETE para courses e subjects.** Criou errado, só dá pra deletar via Mongo Compass.

## Não coberto

- Schemas Mongoose detalhados → [database/course-subject.md](../database/course-subject.md) e [database/user.md](../database/user.md).

---
**Verificado contra:** código em 2026-12-29
**Arquivos cobertos:** backend/api/routes/courseRoutes.js, backend/api/controllers/courseController.js, backend/api/routes/subjectRoutes.js, backend/api/controllers/subjectController.js, backend/api/routes/adminRoutes.js, backend/api/controllers/adminController.js, backend/api/middlewares/requireRole.js, backend/api/scripts/create-admin.js
