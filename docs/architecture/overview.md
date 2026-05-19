# Visão Geral do Monorepo

**Escopo:** Both
**Arquivos primários:** [`backend/api/server.js`](../../backend/api/server.js), [`frontend/app/_layout.tsx`](../../frontend/app/_layout.tsx), [`frontend/lib/api.ts`](../../frontend/lib/api.ts)

## Resumo

Dois processos independentes: API Express + Mongo (`backend/api/`) e app Expo/React Native (`frontend/`). Não há build compartilhado, types compartilhados, nem workspace npm — cada lado tem seu próprio `package.json`. A integração acontece exclusivamente via HTTP REST + JWT.

Para comandos de execução e env vars, ver [`../../README.md`](../../README.md).

## Topologia

```
┌──── frontend (Expo / RN / TS) ────┐         ┌──── backend (Express / JS) ────┐
│  app/ (Expo Router file-based)    │  HTTPS  │  server.js + 8 routers         │
│  lib/api.ts   (axios singleton)   │ ──────► │  /api/{auth,student,...}       │
│  lib/auth.ts  (AsyncStorage)      │   JWT   │  middlewares/auth.js → req.user 
│  hooks/ (useStudent, useActivities)│         │  controllers/ → models/        │
└────────┬──────────────────────────┘         └──────────┬────────┬────────────┘
         │                                                │        │
         │ direta (sem backend)                           │        │ S3-compat
         ▼                                                ▼        ▼
   Google GenAI SDK                                  MongoDB    Cloudflare R2
   (lib/gemini.ts)                                   Atlas      (avatares)
```

## Pontos de entrada

- **Backend bootstrap:** [`server.js:39-58`](../../backend/api/server.js#L39-L58) — registra 8 prefixos `/api/*` e `errorHandler` no final.
- **Frontend bootstrap:** [`app/_layout.tsx:14-33`](../../frontend/app/_layout.tsx#L14-L33) — `Stack` raiz com duas telas: `index` (login) e `(app)` (grupo autenticado).
- **Auth gate:** [`app/index.tsx:25-89`](../../frontend/app/index.tsx#L25-L89) — login → `storeToken` → `router.replace('/dashboard')`.
- **Cliente HTTP:** [`lib/api.ts:35-41`](../../frontend/lib/api.ts#L35-L41) — axios singleton com `baseURL` em `EXPO_PUBLIC_API_URL`, timeout 10 s.

## Invariantes e decisões

- **Sem types compartilhados.** Backend é JS puro; frontend declara seus DTOs em [`types/student.ts`](../../frontend/types/student.ts). Mudanças de contrato exigem atualização manual dos dois lados. Ver [api/student.md](../api/student.md) para o shape canônico.
- **JWT é a única forma de auth.** Todas as rotas exceto `/api/auth/login` passam por [`middlewares/auth.js`](../../backend/api/middlewares/auth.js). Frontend injeta via `setAuthToken` em [`lib/api.ts:121-127`](../../frontend/lib/api.ts#L121-L127), não via interceptor. O middleware seta `req.user = decoded.user` ([`auth.js:41`](../../backend/api/middlewares/auth.js#L41)); controllers acessam o ID via `req.user.id` (não `req.userId`, contrário ao que README.md afirma).
- **Gemini é chamado direto do frontend.** Backend não conhece IA. A API key vaza no bundle por `EXPO_PUBLIC_GEMINI_API_KEY` — decisão consciente, escopo acadêmico.
- **Upload de avatar passa pelo backend.** Frontend envia multipart para `/api/upload/avatar`; backend faz o PUT no R2 com chaves privadas. Não há upload direto cliente→R2.
- **Mixed Content guard.** [`lib/api.ts:44-59`](../../frontend/lib/api.ts#L44-L59) detecta build web HTTPS apontando para API HTTP e alerta. Pegadinha frequente em testes via tunnel Expo.

## Dependências externas

- **MongoDB Atlas** — conectado em [`config/database.js`](../../backend/api/config/database.js).
- **Cloudflare R2** — cliente em [`config/r2.js`](../../backend/api/config/r2.js), usado por [`controllers/uploadController.js`](../../backend/api/controllers/uploadController.js). Ver [modules/avatar-upload.md](../modules/avatar-upload.md).
- **Google GenAI** — SDK `@google/genai` em [`frontend/lib/gemini.ts`](../../frontend/lib/gemini.ts). Ver [modules/chat-ai.md](../modules/chat-ai.md).

## Pegadinhas conhecidas

- **`server.js` bind em `0.0.0.0`** ([`server.js:71`](../../backend/api/server.js#L71)) — feito para permitir acesso de dispositivo físico na rede local. Comportamento esperado, não bug.
- **Rotas `studentRoutes` montadas em `/api/student` (singular).** Não confundir com plural. Existe `GET /api/student/all` para admin (ver [api/student.md](../api/student.md)).
- **`/api/profile` existe além de `/api/upload`** ([`server.js:51,56`](../../backend/api/server.js#L51-L56)). São endpoints sobrepostos para foto de perfil; consolidar é dívida técnica. Ver [api/upload-and-profile.md](../api/upload-and-profile.md).

## Não coberto

- Detalhes de cada rota → [api/](../api/).
- Schemas Mongoose → [database/](../database/).
- Navegação interna do app autenticado → não documentado nesta rodada (ver [`frontend/app/(app)/_layout.tsx`](../../frontend/app/(app)/_layout.tsx)).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/server.js, frontend/app/_layout.tsx, frontend/app/index.tsx, frontend/lib/api.ts
