# Database — Activity

**Escopo:** Backend
**Arquivos primários:** [`models/Activity.js`](../../backend/api/models/Activity.js)

## Resumo

Collection independente de atividades acadêmicas (provas, trabalhos, apresentações). Cada documento referencia um aluno (`User`) e uma disciplina (`Subject`). Único model do projeto com índices pensados para acesso ([`Activity.js:71-74`](../../backend/api/models/Activity.js#L71-L74)).

## Campos ([`Activity.js:22-62`](../../backend/api/models/Activity.js#L22-L62))

| Campo | Tipo | Required | Observações |
|---|---|---|---|
| `title` | String, `trim` | ✓ | |
| `type` | String enum | ✓ | Valores aceitos: `exam`, `assignment`, `presentation` ([`Activity.js:31`](../../backend/api/models/Activity.js#L31)) |
| `date` | Date | ✓ | Aceita ISO ou Date-parseable; serializada como `YYYY-MM-DD` na resposta |
| `subject` | ObjectId → `Subject` | ✓ | |
| `student` | ObjectId → `User` | ✓ | Aluno dono da atividade |
| `description` | String, `trim` | — | |
| `createdAt`, `updatedAt` | Date | — | `updatedAt` setado por `pre('save')` |

## Índices

```js
{ student: 1, date: 1 }   // composto, principal — GET /api/activities ordena por date
{ subject: 1 }
{ date: 1 }
{ type: 1 }
```

O composto `student+date` cobre a query principal `Activity.find({ student }).sort({ date: 1 })` ([`activityController.js:29-31`](../../backend/api/controllers/activityController.js#L29-L31)). Os demais são especulativos — sem queries que os explorem hoje.

## Hooks

- **`pre('save')` updatedAt** ([`Activity.js:65-68`](../../backend/api/models/Activity.js#L65-L68)) — único hook.

## Invariantes e decisões

- **Ownership por `student` ObjectId.** Controller compara `activity.student.toString() !== req.user.id` antes de update/delete. Sem isso, qualquer JWT editava qualquer atividade. Ver [api/activities.md](../api/activities.md).
- **Sem cascade.** Deletar um `User` ou `Subject` não remove `Activities` referenciadas. Frontend lida com isso via fallback `'Disciplina não encontrada'`.
- **Enum strings em inglês**, intencionalmente alinhado ao tipo TS do frontend `'exam' | 'assignment' | 'presentation'` ([`frontend/types/student.ts`](../../frontend/types/student.ts)). Não traduzir.

## Pegadinhas conhecidas

- **`description` é silenciosamente opcional** — controller permite criar atividade sem ela ([`activityController.js:69-72`](../../backend/api/controllers/activityController.js#L69-L72) só exige title/type/date/subject).
- **Resposta perde a hora.** Mesmo que `date` armazene timestamp completo, o GET serializa via `.toISOString().split('T')[0]`. Para feature de horário, modificar formatação no controller.
- **Sem índice em `student+subject`** — se surgir tela "atividades por matéria do aluno", considerar adicionar.

## Não coberto

- CRUD HTTP → [api/activities.md](../api/activities.md).
- Como o frontend consome via `useActivities` → [`frontend/hooks/useActivities.ts`](../../frontend/hooks/useActivities.ts).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/models/Activity.js
