# Ops — Testes

**Escopo:** Both
**Arquivos primários:** [`backend/api/jest.config.js`](../../backend/api/jest.config.js), [`frontend/jest.config.js`](../../frontend/jest.config.js), [`backend/api/tests/integration/`](../../backend/api/tests/integration/), [`frontend/lib/__tests__/`](../../frontend/lib/__tests__/), [`frontend/hooks/__tests__/`](../../frontend/hooks/__tests__/)

## Resumo

Jest dos dois lados. Backend tem 12 suites de integração; frontend tem 3 suites unitárias (api, useStudent, useActivities). **Sem CI configurado** — os testes só rodam localmente quando alguém invoca o script.

## Comandos

| Onde | Script | O que faz |
|---|---|---|
| `backend/api/` | `npm test` | `jest --runInBand --detectOpenHandles` |
| `backend/api/` | `npm run test:integration` | Restringe a `tests/integration` |
| `frontend/` | `npm test` | `jest` |
| `frontend/` | `npm run test:watch` | Watch mode |
| `frontend/` | `npm run test:coverage` | Coverage HTML + texto |

Não duplicar aqui — fonte canônica em [`backend/api/package.json`](../../backend/api/package.json) e [`frontend/package.json`](../../frontend/package.json).

## Suites existentes

### Backend ([`backend/api/tests/integration/`](../../backend/api/tests/integration/))
- `auth.test.js`
- `student.test.js`
- `activity.test.js`
- `course.test.js`
- `access-matrix.test.js`: todas as rotas chamadas como anônimo, aluno, professor e admin, com o status esperado de cada uma. Rota nova em `server.js` sem linha na tabela quebra a suite.
- `admin.test.js`: papel lido do banco, exclusão só de admins e a criação do primeiro admin
- `auth-security.test.js`, `professor.test.js`, `messages.test.js`, `conversations.test.js`, `notifications.test.js`, `study-plan.test.js`

> `upload`, `profile` e `subject` só têm o teste de acesso; o resto do comportamento não está coberto.

### Frontend ([`frontend/lib/__tests__/`](../../frontend/lib/__tests__/), [`frontend/hooks/__tests__/`](../../frontend/hooks/__tests__/))
- `api.test.ts`
- `useStudent.test.ts`
- `useActivities.test.ts`

> Não cobertos: `lib/gemini.ts`, `lib/auth.ts`, qualquer componente UI, qualquer tela.

## Configuração

### Backend ([`backend/api/jest.config.js`](../../backend/api/jest.config.js))
- `testEnvironment: 'node'`
- `testTimeout: 30000` — alto para acomodar conexão Mongo.
- `forceExit: true`, `clearMocks/resetMocks/restoreMocks: true` — defensivo contra handles abertos.
- **Sem `setupFilesAfterEnv`** — cada teste é responsável por subir/derrubar app + conectar Mongo.

### Frontend ([`frontend/jest.config.js`](../../frontend/jest.config.js))
- `preset: 'jest-expo'` — wrapper Babel/transformer para Expo + RN.
- `transformIgnorePatterns` ([`jest.config.js:3-5`](../../frontend/jest.config.js#L3-L5)) — lista explícita de libs que precisam transform. **Adicione aqui se novo pacote RN quebrar parsing.**
- `moduleNameMapper`: `^@/(.*)$` → `<rootDir>/$1` — mesmo alias do `tsconfig.json`.
- `setupFilesAfterEnv: ['<rootDir>/jest.setup.js']`.

## Invariantes e decisões

- **Backend usa Mongo real, não mocks.** Os testes de integração esperam `MONGODB_URI` válido (ou um Mongo de teste — não há fixture/setup automatizado). Rodar com Mongo em prod **destrói dados**. Sempre apontar para banco isolado.
- **Frontend roda em `testEnvironment: 'node'`** — não jsdom. Hooks são testados via `@testing-library/react-native` que abstrai o renderer.
- **`runInBand` no backend** — força execução serial. Necessário porque os testes compartilham a conexão Mongo; paralelo causa race conditions.

## Pegadinhas conhecidas

- **Sem CI.** Tests não rodam automaticamente em push/PR. Nada impede merge de código que quebra suite. Crítico para qualquer reintrodução de regressão.
- **`.env.test` fica fora do git.** Copie `backend/api/.env.test.example` e aponte para um banco só de testes.
- **Cobertura não é monitorada.** `test:coverage` gera relatório local mas não há gate.
- **`detectOpenHandles`** no backend reporta vazamentos mas não falha o run.

## Não coberto

- E2E (Detox, Maestro) → não configurado.
- Linting/typecheck como teste → `tsc --noEmit` não está em script; rodar manual.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/jest.config.js, frontend/jest.config.js, backend/api/package.json, frontend/package.json, backend/api/tests/integration/ (índice), frontend/lib/__tests__/ (índice), frontend/hooks/__tests__/ (índice)
