# Fluxo de Dados — Auth e Fetch

**Escopo:** Both
**Arquivos primários:** [`frontend/lib/auth.ts`](../../frontend/lib/auth.ts), [`frontend/lib/api.ts`](../../frontend/lib/api.ts), [`frontend/hooks/useStudent.ts`](../../frontend/hooks/useStudent.ts), [`backend/api/middlewares/auth.js`](../../backend/api/middlewares/auth.js)

## Resumo

Toda comunicação frontend↔backend segue o mesmo pipeline: tela monta → hook chama função em `lib/api.ts` → axios singleton envia request com `Authorization` header em `defaults` → middleware decoda JWT → controller responde. Não há cache, não há retry no cliente, não há refetch automático.

## Sequência: login → primeira tela autenticada

```
[index.tsx]
  handleLogin                                       ─ index.tsx:25
    └─ login(cpf, senha)                            ─ api.ts:135
         POST /api/auth/login → { token, user }
    └─ storeToken(token)                            ─ auth.ts:11
         ├─ AsyncStorage.setItem('@appfatec:token')
         └─ setAuthToken(token) → apiClient.defaults.headers.Authorization
    └─ router.replace('/dashboard')                 ─ index.tsx:67

[(app)/dashboard.tsx]
  useStudent()                                      ─ hooks/useStudent.ts:28
    └─ fetchStudentData()                           ─ api.ts:165
         GET /api/student  (Authorization injetado em defaults)
              ├─ middlewares/auth.js → req.user = decoded.user
              └─ studentController → User.findById(req.user.id)
```

## Pontos de entrada

- [`storeToken` em auth.ts:11](../../frontend/lib/auth.ts#L11) — persiste no AsyncStorage **e** injeta no axios default header. Operações acopladas — chamar uma sem a outra deixa estado inconsistente.
- [`setAuthToken` em api.ts:121](../../frontend/lib/api.ts#L121) — única forma de configurar/limpar o header `Authorization` do cliente.
- [`useStudent` em useStudent.ts:28](../../frontend/hooks/useStudent.ts#L28) e [`useActivities` em useActivities.ts:28](../../frontend/hooks/useActivities.ts#L28) — disparam fetch no mount via `useEffect`, expõem `{ data, loading, error, refetch }`.
- [`auth.js:19-46`](../../backend/api/middlewares/auth.js#L19-L46) — middleware JWT. Em caso de falha, sempre 401 com `{ message }`.

## Invariantes e decisões

- **Token vive em `apiClient.defaults.headers`, não em interceptor.** Decisão consciente: simplicidade. Consequência: depende de `setAuthToken` ter sido chamado antes do primeiro request — coberto por `storeToken` (login) e *deveria* ser coberto por `initializeAuth` (boot), mas hoje não é. Ver pegadinhas.
- **Hooks não fazem cache.** Cada `useStudent()` montado dispara `GET /api/student` novamente. `refetch` força refetch manual (pull-to-refresh). Não há SWR/React Query.
- **Erros de API são normalizados** em [`api.ts:73-115`](../../frontend/lib/api.ts#L73-L115) para `ApiError { message, status, data }`. Hooks consomem só `message` (ver [useStudent.ts:44-46](../../frontend/hooks/useStudent.ts#L44-L46)).
- **`storage key` é `@appfatec:token`** ([`auth.ts:5`](../../frontend/lib/auth.ts#L5)) — nome estável; mudar quebra sessões existentes.

## Dependências externas

- `@react-native-async-storage/async-storage` — único storage do app.
- `axios` — único cliente HTTP. Timeout fixo 10 s ([`api.ts:6`](../../frontend/lib/api.ts#L6)).
- `jsonwebtoken` — backend, assinatura HS256 com `process.env.JWT_SECRET` via [`config/auth.js`](../../backend/api/config/auth.js).

## Pegadinhas conhecidas

- **`isAuthenticated()` e `initializeAuth()` nunca são chamados.** Existem exportados em [`auth.ts:54,68`](../../frontend/lib/auth.ts#L54-L78), mas grep no app não encontra consumidor. O `index.tsx` não chama `isAuthenticated` no mount: ver [`app/index.tsx`](../../frontend/app/index.tsx), não há `useEffect` para isso. Consequência prática: ao reabrir o app, o usuário sempre cai na tela de login, mesmo com token válido no AsyncStorage; e se conseguisse pular o login, o `Authorization` não estaria injetado no axios (porque ninguém chamou `setAuthToken` no boot).
- **`apiClient.interceptors.request`** ([`api.ts:62-70`](../../frontend/lib/api.ts#L62-L70)) é um no-op — só retorna `config`. Token é injetado por `setAuthToken` em `defaults`, não pelo interceptor. Não adicione lógica de token aqui sem entender essa decisão.
- **Sem refresh token.** Quando o JWT expira, próxima request retorna 401 → `ApiError.message = "Authentication required..."` → hook expõe error. Não há retry, não há logout automático, não há redirect — a tela precisa tratar manualmente.
- **`req.user.id` (não `req.userId`).** O middleware seta `req.user = decoded.user` ([`auth.js:41`](../../backend/api/middlewares/auth.js#L41)); todos os controllers usam `req.user.id`.

## Não coberto

- Shape exato dos payloads de cada endpoint → [api/](../api/).
- Como o login screen valida CPF e formata → [modules/auth-frontend.md](../modules/auth-frontend.md).
- Fluxo de upload (multipart) → [modules/avatar-upload.md](../modules/avatar-upload.md).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** frontend/lib/auth.ts, frontend/lib/api.ts, frontend/hooks/useStudent.ts, frontend/hooks/useActivities.ts, frontend/app/index.tsx, backend/api/middlewares/auth.js
