# Database — Activity

**Escopo:** Backend
**Arquivos primários:** [`models/Activity.js`](../../backend/api/models/Activity.js)

## Resumo

Collection independente de atividades acadêmicas (provas, trabalhos, apresentações). Cada documento referencia uma disciplina (`Subject`) e, **opcionalmente**, um aluno (`User`). Quando `student` é nulo, a atividade é **da turma** (broadcast) — ver seção abaixo.

## Campos ([`Activity.js:22-62`](../../backend/api/models/Activity.js#L22-L62))

| Campo | Tipo | Required | Observações |
|---|---|---|---|
| `title` | String, `trim` | ✓ | |
| `type` | String enum | ✓ | Valores aceitos: `exam`, `assignment`, `presentation` ([`Activity.js:31`](../../backend/api/models/Activity.js#L31)) |
| `date` | Date | ✓ | Aceita ISO ou Date-parseable; serializada como `YYYY-MM-DD` na resposta |
| `subject` | ObjectId → `Subject` | ✓ | |
| `student` | ObjectId → `User` | — | `default: null`. Preenchido = atividade pessoal; `null` = atividade da turma (broadcast) |
| `description` | String, `trim` | — | |
| `createdAt`, `updatedAt` | Date | — | `updatedAt` setado por `pre('save')` |

## Escopo: atividade pessoal vs. atividade da turma

O campo `student` define o escopo:

- **`student` preenchido** → atividade **pessoal**: visível apenas àquele aluno.
- **`student: null`** → atividade **da turma** (broadcast): visível a **todos os alunos com matrícula ativa** na disciplina (`subject`). Criada por professor/admin.

A entrega aos matriculados acontece **na leitura** — `getStudentActivities` une atividades pessoais do aluno com as atividades da turma de suas disciplinas (`materias` com `status === 'ativo'`). Ver [api/activities.md](../api/activities.md#get-apiactivities). Não há fan-out (um documento por aluno); cada atividade da turma é **um único documento**.

## Índices

```js
{ student: 1, date: 1 }    // composto, principal — GET /api/activities ordena por date
{ student: 1, status: 1 }  // PRD 03 — queries por status do aluno
{ student: 1, subject: 1 } // branch "atividade da turma": { student: null, subject: { $in: [...] } }
```

O composto `student+date` cobre a leitura ordenada por data; `student+subject` cobre o branch `{ student: null, subject: { $in: enrolledSubjectIds } }` da atividade da turma. (PRD 04 removeu os índices especulativos `{ subject:1 }`, `{ date:1 }`, `{ type:1 }`.)

## Hooks

- **`pre('save')` FK validation** ([`Activity.js`](../../backend/api/models/Activity.js)) — valida que `subject` existe (sempre) e que `student` existe (**apenas quando preenchido** — `null` é atividade da turma e não dispara a checagem). `createdAt`/`updatedAt` são gerenciados pelo `timestamps: true`.

## Invariantes e decisões

- **Ownership conforme escopo.** `canManageActivity` no controller: atividade pessoal → só o dono; atividade da turma (`student: null`) → só professor/admin (papel buscado no banco, pois o JWT não carrega `role`). Ver [api/activities.md](../api/activities.md).
- **Sem cascade.** Deletar um `User` ou `Subject` não remove `Activities` referenciadas. Frontend lida com isso via fallback `'Disciplina não encontrada'`.
- **Enum strings em inglês**, intencionalmente alinhado ao tipo TS do frontend `'exam' | 'assignment' | 'presentation'` ([`frontend/types/student.ts`](../../frontend/types/student.ts)). Não traduzir.

## Pegadinhas conhecidas

- **`description` é silenciosamente opcional** — controller permite criar atividade sem ela ([`activityController.js:69-72`](../../backend/api/controllers/activityController.js#L69-L72) só exige title/type/date/subject).
- **Resposta perde a hora.** Mesmo que `date` armazene timestamp completo, o GET serializa via `.toISOString().split('T')[0]`. Para feature de horário, modificar formatação no controller.
- **Atividade da turma depende da matrícula ser `ativo`.** Alunos com matrícula `concluído`/`reprovado`/`desistido` não recebem novas atividades da turma; alunos matriculados **após** a criação passam a vê-la normalmente (a entrega é na leitura, não no momento da criação).

## Não coberto

- CRUD HTTP → [api/activities.md](../api/activities.md).
- Como o frontend consome via `useActivities` → [`frontend/hooks/useActivities.ts`](../../frontend/hooks/useActivities.ts).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/models/Activity.js
