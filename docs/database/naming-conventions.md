# Convenções de Nomenclatura — Database

**Escopo:** Backend (MongoDB + Mongoose)
**Arquivos primários:** [`backend/api/models/`](../../backend/api/models/)

## Resumo

Quatro regras descrevem a realidade atual do schema (não prescrevem renames retroativos). Existem por duas razões: (a) o domínio do TCC casa com termos do SIGA em pt-BR; (b) os tipos canônicos e enums vieram de tutoriais/SDKs em inglês. O resultado é um mix que precisa ser disciplinado a partir de agora — não corrigido para trás.

## 1. Campos de domínio em pt-BR alinhados ao SIGA

Campos que representam **conceitos do domínio acadêmico FATEC/SIGA** ficam em português, no mesmo termo que o aluno verá no portal oficial.

| Campo | Onde aparece | Por quê |
|---|---|---|
| `nome`, `email`, `cpf`, `senha`, `ra` | [`User`](../../backend/api/models/User.js) | Termos do cadastro FATEC. |
| `materias`, `notas`, `presenca` | [`User.materias[]`](../../backend/api/models/User.js) embedded | "Matérias" e "notas" são o vocabulário do aluno. |
| `curso`, `coordenador`, `professor` | [`Course`](../../backend/api/models/Course.js), [`Subject`](../../backend/api/models/Subject.js) | Termos institucionais. |
| `cargaHoraria`, `semestre`, `preRequisitos`, `codigo` | [`Subject`](../../backend/api/models/Subject.js), [`Course`](../../backend/api/models/Course.js) | Espelham a ementa SIGA. |
| `aulasTotais`, `faltas` | `User.materias[].presenca` | Mesmos rótulos da página de frequência SIGA. |
| `dataMatricula`, `dataConclusao` | `User.materias[]` | Domínio acadêmico. |

**Regra:** se um campo novo descreve um conceito que existe no SIGA com nome em pt-BR, mantenha o nome em pt-BR.

## 2. Enums e tipos técnicos em inglês

Enums que vieram de padrões de software (não do SIGA) ficam em inglês, lowercase. Idem para tipos discriminadores técnicos.

| Campo | Valores | Origem |
|---|---|---|
| `Activity.type` | `"exam"`, `"assignment"`, `"presentation"` | [`Activity.js`](../../backend/api/models/Activity.js) |
| `Activity.status` | `"scheduled"`, `"completed"`, `"missed"`, `"cancelled"` | [`Activity.js`](../../backend/api/models/Activity.js) |
| `User.role` | `"aluno"`, `"professor"`, `"admin"` | [`User.js`](../../backend/api/models/User.js) — **exceção legítima** (pt-BR porque são papéis institucionais SIGA) |

**Regra:** novos enums entram em inglês a menos que descrevam diretamente um conceito SIGA (como `role`).

## 3. Collections em PascalCase singular

Cada model exporta no singular; o Mongoose pluraliza automaticamente para a collection. Não force `mongoose.model('Users', ...)` no plural — deixe o framework cuidar.

| Model file | `mongoose.model` | Collection física |
|---|---|---|
| `User.js` | `"User"` | `users` |
| `Course.js` | `"Course"` | `courses` |
| `Subject.js` | `"Subject"` | `subjects` |
| `Activity.js` | `"Activity"` | `activities` |
| `Professor.js` | `"Professor"` | `professors` |
| `StudyPlan.js` | `"StudyPlan"` | `studyplans` |

**Regra:** PascalCase singular no JS, plural automático no Mongo.

## 4. Timestamps em camelCase em inglês

Datas técnicas usam o padrão `{ timestamps: true }` do Mongoose, que gera `createdAt` e `updatedAt` em camelCase inglês. Campos de data **de domínio** (vistos pelo aluno) ficam em pt-BR (`dataMatricula`, `dataConclusao`).

| Campo | Tipo | Convenção |
|---|---|---|
| `createdAt`, `updatedAt` | Técnico (Mongoose default) | camelCase en |
| `dataMatricula`, `dataConclusao` | Domínio (visível ao aluno) | camelCase pt-BR |
| `date`, `dueDate`, `completedDate` | Técnico ([`Activity`](../../backend/api/models/Activity.js)) | camelCase en |

**Regra:** se a data é metadata do registro, en. Se é informação que o aluno vê com label em português, pt-BR.

## Decisão consciente — campos legados pt-BR ficam

Não renomeie `materias` → `subjects`, `notas` → `grades`, `presenca` → `attendance` no schema. O frontend mobile (`frontend/types/student.ts`) e o `studentController` (em [`studentController.js`](../../backend/api/controllers/studentController.js)) **mapeiam** pt-BR ↔ en na fronteira HTTP. O contrato do app permanece em inglês; o banco permanece em pt-BR. Isso é proposital: alinha com o SIGA, evita migração destrutiva, mantém o app idiomático.

## Não coberto

- Schemas em detalhe → [database/user.md](user.md), [database/course-subject.md](course-subject.md), [database/activity.md](activity.md).
- Mapping HTTP layer → [api/student.md](../api/student.md).

---
**Verificado contra:** `29e387f` em 2026-05-24
**Arquivos cobertos:** backend/api/models/User.js, Course.js, Subject.js, Activity.js, Professor.js, StudyPlan.js
