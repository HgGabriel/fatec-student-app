# Roadmap — Maturidade do Banco de Dados

**Escopo:** Backend
**Arquivos primários:** [`backend/api/models/`](../../backend/api/models/), [`backend/api/controllers/`](../../backend/api/controllers/), [`backend/api/config/database.js`](../../backend/api/config/database.js)

## Resumo

Análise profunda do banco MongoDB/Mongoose realizada em 2026-05-21. **Veredito de maturidade: 4/10** — MVP coerente para escopo TCC, com decisões conscientes de design, mas **não pronto para produção**. O design é salvável; o trabalho é operacional e de hardening, não de rearquitetura.

Esta doc é o **índice** do roadmap de refatoração. Detalhes por prioridade:

- [database-p0-blockers.md](./database-p0-blockers.md) — Bloqueadores absolutos (~10h)
- [database-p1-production-readiness.md](./database-p1-production-readiness.md) — Pré-produção (~24h)
- [database-p2-hardening.md](./database-p2-hardening.md) — Hardening e conformidade (~32h)

## Top 5 críticos

1. **Rotas CRUD administrativas expostas sem JWT** (`/api/student/*`, `/api/courses/*`, `/api/subjects/*`) — qualquer requisição cria/deleta alunos.
2. **Zero integridade referencial** — sem validação de FKs, sem cascade delete, sem transações multi-document. Deletar um `Subject` deixa órfãos em `Course.materias`, `User.materias` e `Activity`.
3. **Sem rate limit no login + backdoor CPF `"11111111111"`** — brute force trivial em `POST /api/auth/login`.
4. **Professor não é entidade** — duplicado como sub-documento em `Subject` e `Course`; atualização de dados do professor exige varredura de toda a coleção.
5. **`Activity` incompleto** — sem `status`, `grade` ou `dueDate`; frontend não consegue rastrear conclusão nem integrar notas de atividades.

## Pontos fortes (manter)

- Schema simples e coerente para MVP, decisão de embed `User.materias[]` apropriada para volume FATEC (~24 matérias/aluno).
- Validação de CPF robusta (`cpfValidator.isValidCpf` + format) em [User.js:92-98](../../backend/api/models/User.js#L92-L98).
- `senha` com `select: false` e bcrypt hook ([User.js:103](../../backend/api/models/User.js#L103), [User.js:145-162](../../backend/api/models/User.js#L145-L162)).
- Índice composto `{student, date}` em Activity ([Activity.js:71](../../backend/api/models/Activity.js#L71)) — cobre a query principal.
- Testes de integração existem em [backend/api/tests/integration/](../../backend/api/tests/integration/).

## Backlog priorizado

| P | Item | Esforço | Doc |
|---|---|---|---|
| **P0** | Aplicar JWT em rotas CRUD de student/courses/subjects | 2h | [P0](./database-p0-blockers.md#1-rotas-crud-expostas-sem-jwt) |
| **P0** | Validação de FKs em controllers de Course/Subject | 4h | [P0](./database-p0-blockers.md#2-sem-validação-de-foreign-keys) |
| **P0** | `express-rate-limit` em `/api/auth/login` | 1h | [P0](./database-p0-blockers.md#3-sem-rate-limit-no-login) |
| **P0** | Remover backdoor CPF `"11111111111"` | 30m | [P0](./database-p0-blockers.md#4-backdoor-cpf) |
| **P0** | Rotacionar segredos vazados em `app.yaml` | 2h | [P0](./database-p0-blockers.md#5-credenciais-versionadas) |
| **P0** | Criar model `Professor`, migrar `Subject.professor` e `Course.coordenador` | 6h | [P0](./database-p0-blockers.md#6-professor-como-sub-documento-não-normalizado) |
| **P0** | Remover campo `faltas` raiz duplicado em `User.materias` | 2h | [P0](./database-p0-blockers.md#7-campo-faltas-duplicado-em-usermaterias) |
| **P0** | Enriquecer `Activity` com `status`, `grade`, `dueDate` | 4h | [P0](./database-p0-blockers.md#8-activity-sem-status-nota-e-prazo) |
| **P1** | Cascade delete em `Subject` (Course/User/Activity) | 4h | [P1](./database-p1-production-readiness.md#1-cascade-delete) |
| **P1** | Refatorar `studentController` para agregação `$lookup` | 6h | [P1](./database-p1-production-readiness.md#2-eliminar-n1-com-lookup) |
| **P1** | Transações em criação de Activity + matrícula | 3h | [P1](./database-p1-production-readiness.md#3-transações-multi-document) |
| **P1** | `migrate-mongo` + primeira migração (remover `faltas` morto) | 8h | [P1](./database-p1-production-readiness.md#4-estratégia-de-migrations) |
| **P1** | Pool tuning + retry no connect | 2h | [P1](./database-p1-production-readiness.md#5-connection-pooling-e-retry) |
| **P1** | Índices `{curso:1}` em User, `{semestre:1}` em Subject | 1h | [P1](./database-p1-production-readiness.md#6-índices-faltantes) |
| **P1** | Adicionar `status` e `dataMatricula` em `User.materias[]` | 4h | [P1](./database-p1-production-readiness.md#7-matrícula-sem-status-e-sem-data-de-matrícula) |
| **P1** | Criar model `AttendanceRecord` para presença granular por aula | 6h | [P1](./database-p1-production-readiness.md#8-presença-sem-granularidade-por-aula) |
| **P2** | Histórico de notas (`GradeHistory`) com TTL 5 anos | 8h | [P2](./database-p2-hardening.md#0-histórico-de-notas-gradehistory) |
| **P2** | Audit trail genérico de mudanças em documentos | 8h | [P2](./database-p2-hardening.md#1-audit-trail) |
| **P2** | Paginação em listagens admin | 4h | [P2](./database-p2-hardening.md#2-paginação) |
| **P2** | Soft delete (LGPD) | 6h | [P2](./database-p2-hardening.md#3-soft-delete) |
| **P2** | Validador `faltas ≤ aulasTotais` | 2h | [P2](./database-p2-hardening.md#4-validador-de-presença) |
| **P2** | Estratégia de backup + teste de restore | 4h | [P2](./database-p2-hardening.md#5-backup-e-restore) |
| **P2** | Remover índices especulativos (`role`, `Activity.date`, `Activity.type`) | 30m | [P2](./database-p2-hardening.md#6-remover-índices-especulativos) |
| **P2** | Recálculo de `progressoCurso` (hoje sempre 0) | 2h | [P2](./database-p2-hardening.md#7-progressocurso-nunca-atualizado) |
| **P2** | Profiler de queries lentas | 1h | [P2](./database-p2-hardening.md#8-profiler-de-queries-lentas) |
| **P2** | Documentar naming conventions DB | 2h | [P2](./database-p2-hardening.md#9-naming-conventions) |
| **P3** | Encryption de CPF (LGPD) | 8h | [P2](./database-p2-hardening.md#10-encryption-de-pii-futuro) |
| **P3** | Migrar `materias` embedded → coleção `Enrollment` | futuro | [P2](./database-p2-hardening.md#11-refactor-materias-embedded-futuro) |

## Critério para entrar em produção

- **Todos os P0 resolvidos** (não-negociável — bloqueia deploy).
- **Pelo menos 80% dos P1 resolvidos** — itens restantes devem ter mitigação documentada.
- **P2/P3 podem entrar pós-launch** com plano de execução documentado.

## Não coberto

- Estimativas de calendário (depende de alocação do time).
- Decisões de priorização entre features novas vs. dívida técnica — decisão de produto.
- Análise de carga real (sem métricas de produção disponíveis).

---
**Verificado contra:** branch `feat/api-tester-vite-shadcn`, commit `6c50324` em 2026-05-21
**Arquivos cobertos:** backend/api/models/{User,Course,Subject,Activity}.js, backend/api/controllers/*, backend/api/config/database.js, backend/api/server.js, backend/api/routes/*
