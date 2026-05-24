# Database — Course e Subject

**Escopo:** Backend
**Arquivos primários:** [`models/Course.js`](../../backend/api/models/Course.js), [`models/Subject.js`](../../backend/api/models/Subject.js)

## Resumo

`Course` representa um curso (ADS, GTI etc.); `Subject` representa uma disciplina. Relação **N:N parcial**: `Course.materias[]` aponta para `Subject`s, mas `Subject` não conhece o curso. Pré-requisitos entre disciplinas existem no schema mas não são utilizados por nenhum endpoint.

## `Course` ([`Course.js:19-62`](../../backend/api/models/Course.js#L19-L62))

| Campo | Tipo | Required | Único | Observações |
|---|---|---|---|---|
| `nome` | String | ✓ | ✓ | |
| `codigo` | String | ✓ | ✓ | |
| `descricao` | String | ✓ | — | |
| `duracao` | Number ≥ 1 | ✓ | — | Em semestres |
| `coordenador` | ObjectId → `User` (com `role="professor"`) | — | — | Validado em `pre('save')`. Migrado de subdoc embedded → `ref: 'Professor'` → `ref: 'User'` (Fase 3) |
| `materias` | `[ObjectId → Subject]` (cada elemento required) | — | — | Array das disciplinas do curso |
| `createdAt`, `updatedAt` | Date | — | — | `updatedAt` por `pre('save')` |

Sem índices custom além dos `unique`.

## `Subject` ([`Subject.js:24-73`](../../backend/api/models/Subject.js#L24-L73))

| Campo | Tipo | Required | Único | Observações |
|---|---|---|---|---|
| `nome` | String | ✓ | ✓ | |
| `codigo` | String | ✓ | ✓ | |
| `descricao` | String | ✓ | — | |
| `cargaHoraria` | Number ≥ 1 | ✓ | — | |
| `professor` | ObjectId → `User` (com `role="professor"`) | ✓ | — | Validado em `pre('save')`. Migrado de subdoc embedded → `ref: 'Professor'` → `ref: 'User'` (Fase 3) |
| `semestre` | Number ≥ 1 | ✓ | — | |
| `preRequisitos` | `[ObjectId → Subject]` | — | — | Auto-referência. **Não usado por nenhum controller.** |
| `createdAt`, `updatedAt` | Date | — | — | |

Sem índices custom.

## Hooks

- Ambos têm apenas `pre('save')` para atualizar `updatedAt`. Sem hash, sem cascade.

## Invariantes e decisões

- **Relação Curso→Matérias é unidirecional.** Para "quais cursos contém esta matéria", precisa `Course.find({ materias: subjectId })`. Não há campo reverso em `Subject`.
- **`professor` é referência ao `User` com `role: 'professor'`** (Fase 3 da migração — unificação role-based). Antes existia uma collection `Professor` separada (eliminada). Atualização de dados do professor ocorre num único documento `User`. Ver [database/user.md](./user.md) e o script [`migrate-professor-to-user.js`](../../backend/api/scripts/migrate-professor-to-user.js).
- **`preRequisitos` é capacidade não usada.** Schema permite, mas nenhum endpoint cria/lê/valida. Considerar remover para evitar "feature fantasma".

## Pegadinhas conhecidas

- **`createSubject` exige `semestre`** ([`subjectController.js:33`](../../backend/api/controllers/subjectController.js#L33)) — campo numérico, sem default. POST sem ele retorna 400.
- **`createSubject` e `createCourse` aceitam professor/coordenador como `_id`, `{email}` ou `{_id}` — mas NÃO criam User automaticamente** (Fase 3). Se passar `{email}` e o User não existir com `role="professor"`, retorna 400 pedindo cadastro prévio em `/api/student`.
- **`Course.materias` exige array não-vazio na prática.** `materias: { required: true }` em cada elemento ([`Course.js:52`](../../backend/api/models/Course.js#L52)) significa que cada item do array é required — não que o array seja non-empty. Mas `createCourse` exige a chave `materias` no body ([`courseController.js:40`](../../backend/api/controllers/courseController.js#L40)), então na prática um curso sem disciplinas não é criado via API.
- **Sem validação de existência de `materias`/`preRequisitos`.** Você cria `Course` apontando para ObjectIds inexistentes; o erro só aparece em `populate`.

## Não coberto

- Como `Subject.professor` aparece em respostas de aluno → ver mapeamento em [`studentController.js:154`](../../backend/api/controllers/studentController.js#L154).
- Endpoints CRUD → [api/courses-subjects-admin.md](../api/courses-subjects-admin.md).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/models/Course.js, backend/api/models/Subject.js
