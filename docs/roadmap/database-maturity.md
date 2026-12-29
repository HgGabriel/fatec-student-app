# Roadmap — Maturidade do Banco de Dados (TCC)

**Escopo:** Backend — Trabalho de Conclusão de Curso (TCC acadêmico, sem usuários reais)
**Arquivos primários:** [`backend/api/models/`](../../backend/api/models/), [`backend/api/controllers/`](../../backend/api/controllers/), [`backend/api/config/database.js`](../../backend/api/config/database.js)

## Resumo

Análise do MongoDB/Mongoose realizada em 2026-05-21. **Veredito de maturidade: 6/10 (escala TCC)** — Schema coerente e funcional para escopo acadêmico demonstrativo. Trabalho necessário é principalmente em segurança (validações de FK, auth em rotas), não rearquitetura.

**Nota sobre escala:** Esta é escala TCC, não SaaS produção. Um 6/10 TCC significa: seguro o suficiente para não perder dados em uso didático, com integridade referencial básica e permissões bem definidas. Não é esperado suportar 1M de usuários simultâneos.

Esta doc é o **índice** do roadmap. Detalhes por prioridade:

- [database-p0-blockers.md](./database-p0-blockers.md) — Segurança crítica TCC (auth, rate limit)
- [database-p1-production-readiness.md](./database-p1-production-readiness.md) — Integridade de dados (FKs, índices)
- [database-p2-hardening.md](./database-p2-hardening.md) — Observabilidade e hardening

## Top 5 críticos (P0)

> Os cinco foram resolvidos depois desta análise. A situação atual de cada um está em [database-p0-blockers.md](./database-p0-blockers.md).

1. **Rotas CRUD sem JWT** — [`studentRoutes.js:10-20`](../../backend/api/routes/studentRoutes.js#L10-L20) expõe POST/PUT/DELETE de alunos sem autenticação.
2. **Sem validação de Foreign Keys** — [`Course.js:49-52`](../../backend/api/models/Course.js#L49-L52) referencia Subject sem validar existência; [`User.js:120-124`](../../backend/api/models/User.js#L120-L124) idem.
3. **Sem rate limit + backdoor CPF** — [`authController.js:39`](../../backend/api/controllers/authController.js#L39) permite login com CPF `"11111111111"`; sem limite de tentativas.
4. **Professor duplicado em schemas** — [`Subject.js`](../../backend/api/models/Subject.js) e [`Course.js:39-48`](../../backend/api/models/Course.js#L39-L48) embutem professor como sub-documento sem FK.
5. **Activity incompleto** — [`Activity.js`](../../backend/api/models/Activity.js) sem `status`, `grade`, `dueDate`.

## Pontos fortes (manter)

- Schema simples e coerente para MVP, decisão de embed `User.materias[]` apropriada para volume FATEC (~24 matérias/aluno).
- Validação de CPF robusta (`cpfValidator.isValidCpf` + format) em [User.js:92-98](../../backend/api/models/User.js#L92-L98).
- `senha` com `select: false` e bcrypt hook ([User.js:103](../../backend/api/models/User.js#L103), [User.js:145-162](../../backend/api/models/User.js#L145-L162)).
- Índice composto `{student, date}` em Activity ([Activity.js:71](../../backend/api/models/Activity.js#L71)) — cobre a query principal.
- Testes de integração existem em [backend/api/tests/integration/](../../backend/api/tests/integration/).

## Backlog priorizado (sem estimativas em horas)

### P0 — Bloqueadores de Segurança (concluído)

| Item | Dependências | Doc |
|------|---|---|
| Aplicar middleware `auth` em rotas CRUD (`/api/student/*`, `/api/courses/*`, `/api/subjects/*`) | — | [P0](./database-p0-blockers.md#1-rotas-crud-expostas-sem-jwt) |
| Validação de FKs em Course, User, Activity (`pre('save')`) | — | [P0](./database-p0-blockers.md#2-sem-validação-de-foreign-keys) |
| Rate limit em `/api/auth/login` (5 tentativas / 15min) | — | [P0](./database-p0-blockers.md#3-sem-rate-limit-no-login) |
| Remover backdoor CPF ou gating por `NODE_ENV` | — | [P0](./database-p0-blockers.md#4-backdoor-cpf) |
| Rotacionar segredos e limpar git history | — | [P0](./database-p0-blockers.md#5-credenciais-versionadas) |
| Criar model `Professor`, migrar `Subject.professor` e `Course.coordenador` | FKs validadas | [P0](./database-p0-blockers.md#6-professor-como-sub-documento-não-normalizado) |
| Remover campo `faltas` raiz duplicado em `User.materias[].faltas` | — | [P0](./database-p0-blockers.md#7-campo-faltas-duplicado-em-usermaterias) |
| Enriquecer `Activity` com `status`, `grade`, `dueDate` | — | [P0](./database-p0-blockers.md#8-activity-sem-status-nota-e-prazo) |

### P1-critical — Integridade de Dados (deve ser feito antes do "launch" do TCC)

| Item | Dependências | Doc |
|------|---|---|
| Transações multi-document em controllers que escrevem em 2+ collections | P0 concluído | [P1](./database-p1-production-readiness.md#1-transações-multi-document) |
| Strategy doc de deploy/rollback de migrations (conceitual) | — | [P1](./database-p1-production-readiness.md#2-estratégia-de-migrations) |
| Índices para query patterns: `{curso:1}` em User, `{semestre:1}` em Subject | — | [P1](./database-p1-production-readiness.md#3-índices-faltantes) |

### P1-polish — Melhoria de Dados (após P1-critical, ainda no escopo TCC)

| Item | Dependências | Doc |
|------|---|---|
| Matrícula com `status` e `dataMatricula` | Migração de dados | [P1](./database-p1-production-readiness.md#4-matrícula-sem-status-e-data-de-matrícula) |
| Connection pooling tuning + retry | — | [P1](./database-p1-production-readiness.md#5-connection-pooling-e-retry) |
| `progressoCurso` calculado on-the-fly (mover de P3) | — | [P1](./database-p1-production-readiness.md#6-progressocurso-nunca-atualizado) |

### P2 — Observabilidade e Hardening (pós-launch com plano)

| Item | Dependências | Doc |
|------|---|---|
| Paginação em endpoints admin (`/api/admin/*`) | — | [P2](./database-p2-hardening.md#1-paginação) |
| Backup + restore Atlas com validação periódica | — | [P2](./database-p2-hardening.md#2-backup-e-restore) |
| Remover índices especulativos (`{role:1}`, `Activity.{date:1, type:1}`) | — | [P2](./database-p2-hardening.md#3-remover-índices-especulativos) |
| Profiler de queries lentas (Atlas Performance Advisor) | — | [P2](./database-p2-hardening.md#4-profiler-de-queries-lentas) |
| Documentar naming conventions (pt-BR vs en) | — | [P2](./database-p2-hardening.md#5-naming-conventions) |

### Itens descartados (escopo TCC)

| Item | Justificativa |
|------|---|
| Cascade delete em Subject/Course | Dev/staging tolera dados órfãos em volume TCC. Implementar via soft-delete se necessário. |
| N+1 optimization (GET /api/student) | ~200ms de ganho não justifica refactor em escopo demonstrativo. Mitigar via batch queries em P1-polish. |
| AttendanceRecord como collection separada | Embedded array `User.materias.presenca` é suficiente para volume TCC (~20-30 aulas/semestre). |
| Audit trail genérico | Sem usuários reais, não há compliance obrigatória. Simplificar para logs de nota em `GradeHistory` se necessário. |
| Soft delete LGPD-completo | Sem usuários reais, não há direito ao esquecimento efetivo. |
| Encryption de CPF | Escopo TCC aceita CPF em plaintext com segurança em layer HTTP (HTTPS). |

## Critério para TCC "launch ready"

- **Todos os P0 resolvidos** (segurança mínima).
- **P1-critical concluído** (integridade + transações).
- **P1-polish em execução** (pode ter delay sem bloquear apresentação).
- **P2 com plano documentado** (não precisa estar implementado).

## Notas sobre escopo TCC

- Sem estimativas em horas — escopo é acadêmico, com deadline flexível.
- Volume de dados: ~50-100 alunos, ~30 disciplinas, ~500 atividades. Não requer sharding.
- Sem SLA de uptime; downtime de dev/staging é aceitável para refactor.
- Auth é "autenticado vs não-autenticado" — sem granulação de `role` (professor/admin) nesta fase.

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
**Análise incluiu:** [backend/api/models/](../../backend/api/models/), [backend/api/routes/](../../backend/api/routes/), [backend/api/controllers/](../../backend/api/controllers/), [backend/api/config/database.js](../../backend/api/config/database.js)
