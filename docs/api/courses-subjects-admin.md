# API — Courses, Subjects, Admin

**Escopo:** Backend
**Arquivos primários:** [`routes/courseRoutes.js`](../../backend/api/routes/courseRoutes.js), [`routes/subjectRoutes.js`](../../backend/api/routes/subjectRoutes.js), [`routes/adminRoutes.js`](../../backend/api/routes/adminRoutes.js)

## Resumo

Três grupos auxiliares para CRUD de cursos, disciplinas e usuários admin. **Nenhum tem autenticação.** Hoje servem para seed/admin manual via cliente HTTP — qualquer cliente pode listar, criar ou destruir esses recursos.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/courses/` | JWT | [`getAllCourses`](../../backend/api/controllers/courseController.js#L28) | 200, 500 |
| POST | `/api/courses/` | JWT | [`createCourse`](../../backend/api/controllers/courseController.js#L47) | 201, 400, 500 |
| GET | `/api/subjects/` | JWT | [`getAllSubjects`](../../backend/api/controllers/subjectController.js#L65) | 200, 500 |
| POST | `/api/subjects/` | JWT | [`createSubject`](../../backend/api/controllers/subjectController.js#L24) | 201, 400, 500 |
| POST | `/api/admin/` | **— (público)** | [`createAdmin`](../../backend/api/controllers/adminController.js#L24) | 201, 400, 500 |
| DELETE | `/api/admin/` | **— (público)** | [`deleteAdmin`](../../backend/api/controllers/adminController.js#L57) | 200, 404, 500 |

> 🚨 **`POST /api/admin` é o pior caso:** qualquer cliente cria usuário com `role: "admin"`. Bloqueio antes de produção é obrigatório.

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
{ "nome": "...", "codigo": "MAT001", "descricao": "...", "cargaHoraria": 80, "professor": "...", "semestre": 1 }
```

**`POST /api/admin/`** — `email` é opcional, demais obrigatórios ([`adminController.js:27-31`](../../backend/api/controllers/adminController.js#L27-L31)):
```json
{ "nome": "...", "cpf": "12345678909", "senha": "...", "email": "..." }
```

**`DELETE /api/admin/`** — busca por `cpf` no body (não path param):
```json
{ "cpf": "12345678909" }
```

## Invariantes e decisões

- **`Course.codigo`, `Subject.codigo`, `User.cpf` são únicos.** POST retorna 400 com mensagem específica se já existir (`"Curso já existe."`, etc.).
- **`createAdmin` reutiliza model `User`** ([`adminController.js:41-47`](../../backend/api/controllers/adminController.js#L41-L47)) — admins não são uma collection separada, são `User` com `role: "admin"`. Ver [database/user.md](../database/user.md).
- **`getAllCourses` faz `populate('materias')`** ([`courseController.js:29`](../../backend/api/controllers/courseController.js#L29)) — útil para listagem rica, custo extra por listagem.
- **`deleteAdmin` busca por `cpf` direto** ([`adminController.js:61`](../../backend/api/controllers/adminController.js#L61)) — sem normalizar (sem `replace(/\D/g, "")` como em `createAdmin` linha 34). Se o body vier com máscara, não encontra. Inconsistência.

## Pegadinhas conhecidas

- **Resposta de listagem mudou de array para envelope `{data, pagination}` (PRD 05).** Clientes legados que tratavam o corpo como array direto quebram. O `api-tester/` já faz fallback (`r.data ?? r`).
- **`deleteAdmin` deleta qualquer `User`, não só admins.** A query `User.findOne({ cpf })` não filtra por `role`. Pode apagar um aluno via `DELETE /api/admin` se seu CPF for conhecido. Bug real.
- **`createSubject` exige `semestre`** mas o model `Subject` provavelmente não tem esse campo (verificar em [database/course-subject.md](../database/course-subject.md)). Resultado: campo aceito mas descartado silenciosamente pelo Mongoose schema.
- **`createCourse` exige `materias` no body** — array de ObjectIds de Subjects existentes. Não há validação de existência; ObjectId inválido aparece só ao popular em `getAllCourses`.
- **Sem PUT/DELETE para courses e subjects.** Criou errado, só dá pra deletar via Mongo Compass.

## Não coberto

- Schemas Mongoose detalhados → [database/course-subject.md](../database/course-subject.md) e [database/user.md](../database/user.md).

---
**Verificado contra:** `29e387f` em 2026-05-24
**Arquivos cobertos:** backend/api/routes/courseRoutes.js, backend/api/controllers/courseController.js, backend/api/routes/subjectRoutes.js, backend/api/controllers/subjectController.js, backend/api/routes/adminRoutes.js, backend/api/controllers/adminController.js
