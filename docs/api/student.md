# API — Estudante

**Escopo:** Backend
**Arquivos primários:** [`routes/studentRoutes.js`](../../backend/api/routes/studentRoutes.js), [`controllers/studentController.js`](../../backend/api/controllers/studentController.js), [`middlewares/studentCheck.js`](../../backend/api/middlewares/studentCheck.js)

## Resumo

Endpoints CRUD em torno do model `User` (que armazena alunos, professores e admins). O único endpoint realmente consumido pelo app é `GET /` — retorna o perfil do aluno autenticado com agregações pré-calculadas. As demais rotas existem para administração/seed e **não têm autenticação**.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/student/` | JWT | [`getStudentData`](../../backend/api/controllers/studentController.js#L27) | 200, 401, 404, 500 |
| GET | `/api/student/all` | JWT | [`getAllStudents`](../../backend/api/controllers/studentController.js#L173) | 200, 500 |
| POST | `/api/student/` | **— (público)** | [`createStudent`](../../backend/api/controllers/studentController.js#L190) | 201, 400, 500 |
| PUT | `/api/student/:id` | **— (público)** | [`updateStudent`](../../backend/api/controllers/studentController.js#L229) | 200, 404, 500 |
| DELETE | `/api/student/:id` | **— (público)** | [`deleteStudent`](../../backend/api/controllers/studentController.js#L273) | 200, 404, 500 |

> 🚨 **As 4 últimas rotas estão abertas na internet.** Os comentários no [`studentRoutes.js`](../../backend/api/routes/studentRoutes.js#L10-L19) admitem "sem autenticação para testes".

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
- **`studentCheck` é importado mas nunca aplicado.** [`studentRoutes.js:5`](../../backend/api/routes/studentRoutes.js#L5) faz `require` do middleware mas nenhuma rota o usa. O controller depende só de `auth.js` + checks manuais de `req.user`. Removível.
- **Rotas admin sem autenticação.** Qualquer cliente pode `POST /api/student` e criar usuários com `role: 'aluno'`. Risco crítico se for para produção.
- **`createStudent` não valida formato de CPF** (só normaliza dígitos) — diferente do login. Aceita CPF inválido (ex: `"00000000000"`).
- **`updateStudent` pula campo `senha` se vazio** ([`studentController.js:243-250`](../../backend/api/controllers/studentController.js#L243-L250)) para não hashear string vazia. Hash real fica no pre-save do model `User` (ver [database/user.md](../database/user.md)).
- **30+ linhas de `console.log` por request em `getStudentData`.** Custo de IO em produção; remover/silenciar.

## Não coberto

- Schema do `User` (especialmente `materias` embedded) → [database/user.md](../database/user.md).
- Como o frontend consome via `useStudent` → [architecture/data-flow.md](../architecture/data-flow.md).

---
**Verificado contra:** `29e387f` em 2026-05-24
**Arquivos cobertos:** backend/api/routes/studentRoutes.js, backend/api/controllers/studentController.js, backend/api/middlewares/studentCheck.js
