# Módulo — Auth (Frontend)

**Escopo:** Frontend
**Arquivos primários:** [`app/index.tsx`](../../frontend/app/index.tsx), [`lib/auth.ts`](../../frontend/lib/auth.ts), [`lib/api.ts`](../../frontend/lib/api.ts)

## Resumo

Tela de login (raiz não autenticada) coleta CPF + senha, chama `login()` do `lib/api.ts`, armazena o JWT via `storeToken()` e navega para `/dashboard`. Tudo manual — sem context, sem provider, sem guard de rota.

## Pontos de entrada

- [`LoginScreen` em index.tsx:20](../../frontend/app/index.tsx#L20) — única tela do grupo `(unauthenticated)` raiz.
- [`handleLogin` em index.tsx:25-89](../../frontend/app/index.tsx#L25-L89) — orquestra validação local → request → storage → redirect.
- [`login` em api.ts:135](../../frontend/lib/api.ts#L135) — POST `/api/auth/login`. Já invoca `setAuthToken` automaticamente em caso de sucesso ([`api.ts:149-152`](../../frontend/lib/api.ts#L149-L152)).
- [`storeToken` em auth.ts:11](../../frontend/lib/auth.ts#L11) — persiste no `AsyncStorage` (chave `@appfatec:token`) **e** injeta no axios.

## Fluxo

```
usuário digita CPF/senha
  ↓ handleLogin
  ↓ validação local: 11 dígitos
  ↓ login(cpf, senha) → POST /api/auth/login
  ↓ apiClient.defaults.headers['Authorization'] = `Bearer ${token}`  (api.ts:123)
  ↓ storeToken(token) → AsyncStorage + setAuthToken (redundante mas inofensivo)
  ↓ router.replace('/dashboard')
```

Detalhe: `login()` já chama `setAuthToken` em [`api.ts:150`](../../frontend/lib/api.ts#L150), depois `storeToken` chama de novo em [`auth.ts:15`](../../frontend/lib/auth.ts#L15). Operação idempotente — sem bug, só duplicação.

## Validação local de CPF

[`index.tsx:36-43`](../../frontend/app/index.tsx#L36-L43) — strip não-dígitos e exige 11 caracteres. **Não valida checksum** (algoritmo de DV). Backend faz isso em [`authController.js:39`](../../backend/api/controllers/authController.js#L39).

CPF formatado vem do `MaskInput` ([`index.tsx:114-137`](../../frontend/app/index.tsx#L114-L137), `react-native-mask-input`); o `masked` value (`000.000.000-00`) é mantido no state, dígitos puros derivados antes do request.

## Invariantes e decisões

- **Sem guard de rota.** Nada bloqueia acesso a `/dashboard` sem token. As telas individualmente quebram via `useStudent` (401 → erro), mas o router não intervém.
- **Sem persistência de sessão prática.** `isAuthenticated()` e `initializeAuth()` existem em `lib/auth.ts` mas nunca são chamados. Toda vez que o app abre, o usuário vê a tela de login. Ver [architecture/data-flow.md](../architecture/data-flow.md).
- **Botão "Entrar com Microsoft" é stub** — [`handleMicrosoftLogin` em index.tsx:91-93](../../frontend/app/index.tsx#L91-L93) só dispara `alert()`. Decisão consciente, integração não implementada.
- **Sem logout estruturado.** `removeToken()` existe em [`auth.ts:39`](../../frontend/lib/auth.ts#L39) mas o consumidor é responsável por chamar + redirecionar manualmente. Procurar `removeToken` em `components/profile/` para a implementação atual.
- **Login Biométrico.** Integrado via `expo-local-authentication`. Se habilitado no perfil, o app intercepta a reabertura no layout autenticado (`(app)/_layout.tsx`) exibindo uma tela de bloqueio e solicitando a digital/Face ID. Em caso de 3 falhas seguidas, o app faz fallback para login CPF/senha (usando a flag `bypassAutoLogin` para não entrar em loop infinito de login automático, enquanto mantém o token offline no dispositivo). A flag `justLoggedIn` é ativada no primeiro login manual com sucesso para evitar a solicitação imediata de biometria no redirecionamento.

## Dependências externas

- `@react-native-async-storage/async-storage` — único storage.
- `react-native-mask-input` — máscara de CPF.
- `axios` (via `lib/api.ts`).
- `expo-router` — para `router.replace`.
- `expo-local-authentication` — para verificação e prompt de biometria local.

## Pegadinhas conhecidas

- **Logs barulhentos.** [`index.tsx:25-89`](../../frontend/app/index.tsx#L25-L89) tem 13 `console.log`/`console.error` para debug — incluindo "Token recebido" + 20 primeiros caracteres do JWT ([`index.tsx:59`](../../frontend/app/index.tsx#L59)). Tolerável em dev, deve sair antes de produção.
- **Mensagem genérica "Erro ao fazer login"** sobrescreve erros específicos quando `error.status === 0` (network). Pode confundir diagnóstico.
- **CPF "11111111111" é aceito pelo frontend e pelo backend** (backdoor). Ver [api/auth.md](../api/auth.md).

## Não coberto

- Contrato do endpoint → [api/auth.md](../api/auth.md).
- Validação de CPF (algoritmo) → [`backend/api/utils/cpfValidator.js`](../../backend/api/utils/cpfValidator.js).

---
**Verificado contra:** `0c757b1` modificado em 2026-05-24
**Arquivos cobertos:** frontend/app/index.tsx, frontend/lib/auth.ts, frontend/lib/api.ts, frontend/lib/biometric.ts
