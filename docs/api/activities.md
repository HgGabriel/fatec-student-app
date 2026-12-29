# API — Atividades

**Escopo:** Backend
**Arquivos primários:** [`routes/activityRoutes.js`](../../backend/api/routes/activityRoutes.js), [`controllers/activityController.js`](../../backend/api/controllers/activityController.js), [`models/Activity.js`](../../backend/api/models/Activity.js)

## Resumo

CRUD de atividades escopado ao usuário autenticado. Todas as rotas exigem JWT — único grupo da API onde isso é aplicado via `router.use(auth)` global, não por rota.

Uma atividade tem **dois escopos** conforme o campo `student`:
- **pessoal** (`student` = um aluno): visível só a esse aluno.
- **da turma** (`student: null`): visível a **todos os alunos com matrícula ativa** na disciplina (`subject`). Criada pelo professor da disciplina ou por um admin. Não há fan-out — é **um único documento** entregue na leitura. Ver [database/activity.md](../database/activity.md#escopo-atividade-pessoal-vs-atividade-da-turma).

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/activities/` | JWT | [`getStudentActivities`](../../backend/api/controllers/activityController.js#L26) | 200, 500 |
| POST | `/api/activities/` | JWT | [`createActivity`](../../backend/api/controllers/activityController.js#L64) | 201, 400, 401, 403, 500 |
| PUT | `/api/activities/:id` | JWT | [`updateActivity`](../../backend/api/controllers/activityController.js#L129) | 200, 400, 403, 404, 500 |
| DELETE | `/api/activities/:id` | JWT | [`deleteActivity`](../../backend/api/controllers/activityController.js#L201) | 200, 403, 404, 500 |

Auth global em [`activityRoutes.js:24`](../../backend/api/routes/activityRoutes.js#L24).

## Request body (POST/PUT)

```json
{
  "title": "Prova P3",
  "type": "exam",                 // exam | assignment | presentation
  "date": "2025-10-13",           // ISO date ou Date-parseable
  "subject": "<ObjectId Subject>",
  "description": "opcional"
}
```

PUT aceita parcial — apenas campos presentes são atualizados ([`activityController.js:158-163`](../../backend/api/controllers/activityController.js#L158-L163)).

> ⚠️ **`student` não é lido do body.** No POST, o escopo é definido pelo **papel do autor** (consultado no banco, pois o JWT só carrega `id`): professor da disciplina ou admin → atividade **da turma** (`student: null`), e **403** para professor que não leciona a disciplina; aluno → atividade **pessoal** (`student = req.user.id`).

## Response shape

```json
{
  "id": "<ObjectId>",
  "title": "...",
  "subject": "<nome da disciplina>",   // string, não objeto
  "date": "YYYY-MM-DD",                // sem hora/timezone
  "type": "exam",
  "description": "..."
}
```

GET retorna array desse shape ordenado por `date` ascendente. A query une atividades pessoais do aluno com as atividades da turma de suas disciplinas matriculadas ([`activityController.js`](../../backend/api/controllers/activityController.js)):

```js
$or: [
  { student: req.user.id },                               // pessoais do aluno
  { student: null, subject: { $in: enrolledSubjectIds } } // da turma das suas disciplinas
]
```

`enrolledSubjectIds` vem de `user.materias` filtrado por `status === 'ativo'`. Um aluno **não-matriculado** (ou com matrícula não-ativa) não recebe a atividade da turma.

> ⚠️ **Discrepância com tipo do frontend:** [`types/student.ts`](../../frontend/types/student.ts) tipa `type: 'exam' | 'assignment' | 'presentation'`. Backend valida o mesmo conjunto em [`activityController.js:76`](../../backend/api/controllers/activityController.js#L76). README raiz cita também `'seminar'` — **inexistente no código**, ignorar.

## Invariantes e decisões

- **`subject` na resposta é a string `nome` da disciplina**, não o ObjectId. Vem de `populate('subject', 'nome codigo')` + fallback `'Disciplina não encontrada'` se a disciplina referenciada foi deletada ([`activityController.js:30,37`](../../backend/api/controllers/activityController.js#L30-L37)).
- **`date` é serializada para `YYYY-MM-DD`** via `toISOString().split('T')[0]` ([`activityController.js:38`](../../backend/api/controllers/activityController.js#L38)). Hora e timezone perdidos na resposta — se a feature exigir horário, é necessário expor outro campo.
- **Ownership delegada a `canManageActivity`** ([`activityController.js`](../../backend/api/controllers/activityController.js)) em PUT/DELETE: atividade **pessoal** → só o dono (`activity.student === req.user.id`); atividade **da turma** (`student: null`) → só o professor da disciplina ou um admin (papel buscado no banco). Trocar a `subject` de uma atividade da turma exige lecionar também a nova disciplina. Caso contrário, **403**.
- **`subject` é validada como FK no model** ([`Activity.js`](../../backend/api/models/Activity.js) pre-save) → POST/PUT com disciplina inexistente retorna **400 "Disciplina não existe"**. O fallback `'Disciplina não encontrada'` na resposta GET cobre apenas documentos órfãos (disciplina deletada após a criação).

## Pegadinhas conhecidas

- **Tipo `'seminar'` que aparece em docs antigas/README não existe.** Validação só aceita `exam | assignment | presentation`.
- **Sem paginação.** GET retorna todas as atividades do aluno em um array. Acceitável no escopo atual (poucas atividades/aluno), mas escala mal.
- **Erros 500 expõem `err.message` em `error`** ([`activityController.js:46`](../../backend/api/controllers/activityController.js#L46)) — útil em dev, vaza interna em prod.

## Não coberto

- Schema do `Activity` (campos, índices) → [database/activity.md](../database/activity.md).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/routes/activityRoutes.js, backend/api/controllers/activityController.js
