# API — Autenticação

**Escopo:** Backend
**Arquivos primários:** [`routes/authRoutes.js`](../../backend/api/routes/authRoutes.js), [`controllers/authController.js`](../../backend/api/controllers/authController.js), [`config/auth.js`](../../backend/api/config/auth.js)

## Resumo

Único endpoint público da API. Recebe CPF + senha, valida com bcrypt, retorna JWT HS256 com expiração de 24h. Não há refresh token nem logout server-side. São 5 tentativas a cada 15 minutos por CPF.

## Endpoints

| Método | Path | Auth | Controller | Status codes |
|---|---|---|---|---|
| POST | `/api/auth/login` | — (público) | [`authController.login`](../../backend/api/controllers/authController.js#L32) | 200, 400, 401, 429, 500 |

## Request

```http
POST /api/auth/login
Content-Type: application/json

{ "cpf": "12345678909", "senha": "..." }
```

Aceita CPF com ou sem máscara — o controller normaliza via `cpf.replace(/\D/g, "")` ([`authController.js:44`](../../backend/api/controllers/authController.js#L44)).

## Response

**200 OK** — apenas `{ token }`. **Não inclui dados do usuário.**

```json
{ "token": "eyJhbGciOi..." }
```

> ⚠️ **Mismatch de contrato:** o frontend declara `LoginResponse` com campo `user: { id, name, email }` em [`lib/api.ts:16-23`](../../frontend/lib/api.ts#L16-L23), mas o backend nunca envia. Hoje sem efeito prático porque `response.data.user` não é lido em lugar nenhum (apenas `response.data.token` é). Corrigir um lado ou outro para evitar surpresa futura.

**Erros:**

| Status | Quando | Mensagem |
|---|---|---|
| 400 | falta CPF ou senha | `"CPF e senha são obrigatórios."` |
| 400 | CPF mal formatado | `"Formato de CPF inválido."` |
| 400 | CPF ou senha que não é texto | `"CPF e senha devem ser texto."` |
| 429 | 6ª tentativa em 15 minutos para o mesmo CPF | `"Muitas tentativas de login. Tente novamente em 15 minutos."` |
| 401 | usuário inexistente OU senha errada | `"CPF ou senha inválidos."` |
| 500 | erro interno | `"Erro no servidor"` |

## Payload do JWT

```json
{ "user": { "id": "<mongo-_id-string>" }, "iat": ..., "exp": ... }
```

Assinado com `process.env.JWT_SECRET` ([`config/auth.js:14`](../../backend/api/config/auth.js#L14)), HS256 default, `expiresIn: '24h'` ([`config/auth.js:15`](../../backend/api/config/auth.js#L15)).

Middleware `auth.js` decoda e seta `req.user = decoded.user`, deixando o ID disponível em `req.user.id`. Ver [architecture/data-flow.md](../architecture/data-flow.md).

## Invariantes e decisões

- **Mesmo 401 para "usuário não existe" e "senha errada"** ([`authController.js:50-58`](../../backend/api/controllers/authController.js#L50-L58)). Decisão de segurança — previne enumeração de usuários.
- **CPF `"11111111111"` só passa fora de produção.** Com `NODE_ENV=production` a resposta é 400. Nos outros ambientes ele pula a validação de checksum, mas ainda precisa existir no banco.
- **O limite de tentativas conta os dígitos do CPF**, então mudar a pontuação não zera o contador ([`authRoutes.js`](../../backend/api/routes/authRoutes.js)).
- **`jwtSecret` sem fallback de fato.** Comentário em [`config/auth.js:14`](../../backend/api/config/auth.js#L14) diz "Fallback para um segredo padrão", mas o código não tem fallback — se `JWT_SECRET` estiver vazio, `jwt.sign` falha. Aviso enganoso no comentário.

## Pegadinhas conhecidas

- **`user.findOne({ cpf })` exige CPF sem máscara no banco.** O controller normaliza o input antes da query ([`authController.js:44`](../../backend/api/controllers/authController.js#L44)), então documentos com CPF formatado (`"123.456.789-09"`) **não casam**. Seed/admin deve salvar CPF como 11 dígitos puros.
- **`.select("+senha")`** ([`authController.js:47`](../../backend/api/controllers/authController.js#L47)) — o schema marca `senha` como `select: false`; precisa explicitar para o bcrypt comparar. Replicar isso em qualquer query que precise validar senha.
- ~~Log de senha em texto puro no `catch`~~ — corrigido neste commit. Verifique no `git log` se reapareceu.

## Não coberto

- Como o frontend chama este endpoint → [modules/auth-frontend.md](../modules/auth-frontend.md).
- Validação de CPF (algoritmo) → ver [`utils/cpfValidator.js`](../../backend/api/utils/cpfValidator.js) direto, ~30 linhas.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/routes/authRoutes.js, backend/api/controllers/authController.js, backend/api/config/auth.js, backend/api/utils/cpfValidator.js
