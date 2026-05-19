# API — Atividades

**Escopo:** Backend
**Arquivos primários:** [`routes/activityRoutes.js`](../../backend/api/routes/activityRoutes.js), [`controllers/activityController.js`](../../backend/api/controllers/activityController.js), [`models/Activity.js`](../../backend/api/models/Activity.js)

## Resumo

CRUD escopado ao usuário autenticado. Todas as rotas exigem JWT — único grupo da API onde isso é aplicado via `router.use(auth)` global, não por rota.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| GET | `/api/activities/` | JWT | [`getStudentActivities`](../../backend/api/controllers/activityController.js#L26) | 200, 500 |
| POST | `/api/activities/` | JWT | [`createActivity`](../../backend/api/controllers/activityController.js#L64) | 201, 400, 500 |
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

GET retorna array desse shape ordenado por `date` ascendente ([`activityController.js:31`](../../backend/api/controllers/activityController.js#L31)).

> ⚠️ **Discrepância com tipo do frontend:** [`types/student.ts`](../../frontend/types/student.ts) tipa `type: 'exam' | 'assignment' | 'presentation'`. Backend valida o mesmo conjunto em [`activityController.js:76`](../../backend/api/controllers/activityController.js#L76). README raiz cita também `'seminar'` — **inexistente no código**, ignorar.

## Invariantes e decisões

- **`subject` na resposta é a string `nome` da disciplina**, não o ObjectId. Vem de `populate('subject', 'nome codigo')` + fallback `'Disciplina não encontrada'` se a disciplina referenciada foi deletada ([`activityController.js:30,37`](../../backend/api/controllers/activityController.js#L30-L37)).
- **`date` é serializada para `YYYY-MM-DD`** via `toISOString().split('T')[0]` ([`activityController.js:38`](../../backend/api/controllers/activityController.js#L38)). Hora e timezone perdidos na resposta — se a feature exigir horário, é necessário expor outro campo.
- **Ownership verificada via comparação string** ([`activityController.js:142,213`](../../backend/api/controllers/activityController.js#L142)) — `activity.student.toString() !== req.user.id`. Sem isso, qualquer JWT poderia editar qualquer atividade.
- **Sem validação de existência da `subject` referenciada.** POST aceita qualquer ObjectId; a falha aparece tarde, na resposta GET com `'Disciplina não encontrada'`.

## Pegadinhas conhecidas

- **Tipo `'seminar'` que aparece em docs antigas/README não existe.** Validação só aceita `exam | assignment | presentation`.
- **Sem paginação.** GET retorna todas as atividades do aluno em um array. Acceitável no escopo atual (poucas atividades/aluno), mas escala mal.
- **Erros 500 expõem `err.message` em `error`** ([`activityController.js:46`](../../backend/api/controllers/activityController.js#L46)) — útil em dev, vaza interna em prod.

## Não coberto

- Schema do `Activity` (campos, índices) → [database/activity.md](../database/activity.md).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/routes/activityRoutes.js, backend/api/controllers/activityController.js
