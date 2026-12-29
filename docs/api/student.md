# API — Estudante

**Escopo:** Backend
**Arquivos primários:** [`routes/studentRoutes.js`](../../backend/api/routes/studentRoutes.js), [`controllers/studentController.js`](../../backend/api/controllers/studentController.js), [`middlewares/requireRole.js`](../../backend/api/middlewares/requireRole.js)

## Resumo

Endpoints CRUD em torno do model `User` (que armazena alunos, professores e admins). O único endpoint realmente consumido pelo app é `GET /` — retorna o perfil do aluno autenticado com agregações pré-calculadas. As demais rotas existem para administração. Todas exigem login; criar, alterar e excluir usuários exige também o papel `admin`.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/student/` | JWT | [`getStudentData`](../../backend/api/controllers/studentController.js#L34) | 200, 401, 404, 500 |
| GET | `/api/student/all` | JWT | [`getAllStudents`](../../backend/api/controllers/studentController.js#L173) | 200, 401, 500 |
| GET | `/api/student/:id` | JWT | [`getStudentById`](../../backend/api/controllers/studentController.js#L332) | 200, 401, 404, 500 |
| POST | `/api/student/` | JWT + `admin` | [`createStudent`](../../backend/api/controllers/studentController.js#L202) | 201, 400, 401, 403, 500 |
| PUT | `/api/student/:id` | JWT + `admin` | [`updateStudent`](../../backend/api/controllers/studentController.js#L258) | 200, 401, 403, 404, 500 |
| DELETE | `/api/student/:id` | JWT + `admin` | [`deleteStudent`](../../backend/api/controllers/studentController.js#L315) | 200, 401, 403, 404, 500 |

O papel é conferido no banco a cada requisição por [`requireRole`](../../backend/api/middlewares/requireRole.js). Sem token a resposta é 401; com o login de um aluno ou professor, 403.

`GET /all` e `GET /:id` pedem só o login. Qualquer usuário autenticado lista os demais, e a resposta de `/all` inclui o CPF.

## Response — `GET /api/student/`

Shape exato montado em [`studentController.js:124-156`](../../backend/api/controllers/studentController.js#L124-L156):

```json
{
  "name": "...", "ra": "...", "email": "...",
  "profilePhoto": "<url-r2-or-empty>",
  "courseProgress": 0,
  "courseName": "<curso.nome ou string vazia>",
  "averageGrade": 8.2,
  "attendanceRate": 95.5,
  "totalAbsences": 11,
  "totalSubjects": 5,
  "subjects": [{
    "subject": { "name": "...", "code": "..." },
    "grades": { "P1": 8, "P2": null, "T": 7, "P3": null },
    "attendance": { "totalClasses": 80, "absences": 4 },
    "professor": "<nome do professor ou string vazia>"
  }]
}
```

O tipo `Student` em [`frontend/types/student.ts`](../../frontend/types/student.ts) reflete este formato. Mudanças aqui exigem update do tipo manualmente.

## Paginação — `GET /api/student/all` (PRD 05)

Aceita `page` (default `1`, min `1`) e `limit` (default `20`, max `100`). Sanitização em [`utils/pagination.js`](../../backend/api/utils/pagination.js).

Resposta:

```json
{
  "data": [ /* alunos sem senha, com curso populado (nome) */ ],
  "pagination": { "page": 1, "limit": 20, "total": 137, "totalPages": 7 }
}
```

Usa `Promise.all([User.find({role: 'aluno'}).skip().limit().lean(), User.countDocuments({role: 'aluno'})])`. `.lean()` reduz overhead Mongoose em listagem.

## Invariantes e decisões

- **Agregação acontece no backend, não no banco.** Loop em [`studentController.js:91-109`](../../backend/api/controllers/studentController.js#L91-L109) calcula `averageGrade`, `attendanceRate`, `totalAbsences`. Não é uma `$aggregate` do Mongo — é JS in-process.
- **`averageGrade` trata cada nota como uma observação independente.** Itera P1/P2/T/P3 de **todas** as matérias e divide pelo total. Um aluno com 5 matérias e 4 notas cada → divisão por 20. Notas `null` são ignoradas. **Não é média ponderada por matéria.** Decisão refletida em [`studentController.js:96-101,112-113`](../../backend/api/controllers/studentController.js#L96-L113).
- **Campos sensíveis filtrados via `.select("-senha -cpf")`** ([`studentController.js:73`](../../backend/api/controllers/studentController.js#L73)) — `cpf` é considerado sensível na resposta ao próprio aluno.
- **`populate("curso")` e `populate("materias.materia")`** ([`studentController.js:74-75`](../../backend/api/controllers/studentController.js#L74-L75)) — duas queries extras por request. Sem cache.

## Pegadinhas conhecidas

- **`GET /api/student/all` retorna envelope `{data, pagination}` (PRD 05).** Clientes que esperavam array direto quebram; o `api-tester/Users.tsx` já trata ambos via `r.data ?? r`.
- **`GET /all` e `GET /:id` não conferem o papel.** Falta decidir quem pode ler dados de outros usuários e tirar o CPF da resposta de `/all`.
- **`POST` e `PUT` aceitam `role` no corpo.** É assim que um admin cadastra professores. Se a checagem de papel sair dessas rotas, um aluno consegue se promover a admin.
- **CPF inválido vira 500 em `createStudent`.** O controller só remove a pontuação; quem recusa o CPF é a validação do model `User`, e o erro cai no `catch` genérico.
- **`updateStudent` pula campo `senha` se vazio** ([`studentController.js:274-281`](../../backend/api/controllers/studentController.js#L274-L281)) para não hashear string vazia. Hash real fica no pre-save do model `User` (ver [database/user.md](../database/user.md)).

## Não coberto

- Schema do `User` (especialmente `materias` embedded) → [database/user.md](../database/user.md).
- Como o frontend consome via `useStudent` → [architecture/data-flow.md](../architecture/data-flow.md).

---
**Verificado contra:** código em 2026-12-29
**Arquivos cobertos:** backend/api/routes/studentRoutes.js, backend/api/controllers/studentController.js, backend/api/middlewares/requireRole.js
