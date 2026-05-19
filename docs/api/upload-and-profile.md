# API — Upload e Profile

**Escopo:** Backend
**Arquivos primários:** [`routes/uploadRoutes.js`](../../backend/api/routes/uploadRoutes.js), [`controllers/uploadController.js`](../../backend/api/controllers/uploadController.js), [`routes/profileRoutes.js`](../../backend/api/routes/profileRoutes.js), [`controllers/profileController.js`](../../backend/api/controllers/profileController.js)

## Resumo

**Duas implementações paralelas** para foto de perfil:
- `/api/upload/avatar` — moderno, sobe para Cloudflare R2. **Único consumido pelo app.**
- `/api/profile/photo` — legado, salva em disco local em `backend/api/uploads/`. **Auth comentado** — abertura grave.

Consolidar é dívida técnica conhecida.

## Endpoints

| Método | Path | Auth | Storage | Controller |
|---|---|---|---|---|
| POST | `/api/upload/avatar` | JWT | Cloudflare R2 | [`uploadProfilePhoto`](../../backend/api/controllers/uploadController.js#L6) |
| POST | `/api/profile/photo` | **— (auth comentado)** | Disco local | [`uploadPhoto`](../../backend/api/controllers/profileController.js#L36) |
| GET | `/api/profile/photo` | **— (auth comentado)** | Disco local | [`getPhoto`](../../backend/api/controllers/profileController.js#L113) |
| DELETE | `/api/profile/photo` | **— (auth comentado)** | Disco local | [`deletePhoto`](../../backend/api/controllers/profileController.js#L82) |

`profileRoutes.js` tem `router.use(auth)` e `router.use(studentCheck)` ambos **comentados** em [`profileRoutes.js:9-10`](../../backend/api/routes/profileRoutes.js#L9-L10). Os controllers acessam `req.user.id` — sem auth, isso é `undefined`, e a query `findById(undefined)` cai no `404`. Endpoint funciona como denial-by-bug, não por design.

## POST /api/upload/avatar (caminho ativo)

**Request:**
```http
POST /api/upload/avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

photo=<imagem; máx 5MB; image/*>
```

Multer em memória, limite 5 MB, filtro MIME `image/*` ([`uploadRoutes.js:7-21`](../../backend/api/routes/uploadRoutes.js#L7-L21)).

**Pipeline:**
1. [`uploadController.js:15`](../../backend/api/controllers/uploadController.js#L15) — gera key `avatars/<userId>-<timestamp><ext>`.
2. [`uploadController.js:18-25`](../../backend/api/controllers/uploadController.js#L18-L25) — `PutObjectCommand` para o bucket `R2_BUCKET_NAME`.
3. [`uploadController.js:28`](../../backend/api/controllers/uploadController.js#L28) — monta URL pública: `${R2_PUBLIC_URL}/${key}`.
4. [`uploadController.js:31-35`](../../backend/api/controllers/uploadController.js#L31-L35) — `User.findByIdAndUpdate` salva URL em `fotoPerfil`.

**Response:**
```json
{ "message": "Foto de perfil atualizada com sucesso", "fotoPerfil": "<url>" }
```

## Cliente R2

Configurado em [`config/r2.js`](../../backend/api/config/r2.js) — `S3Client` apontando para `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` com `region: "auto"`. Ver env vars em [`../../README.md`](../../README.md).

## Invariantes e decisões

- **Bucket é público.** A URL retornada depende de `R2_PUBLIC_URL` (domínio público do bucket). Não há signed URL, não há expiração.
- **Key inclui `userId-timestamp`** — não há colisão prática mas também não é segredo. Quem souber o `userId` e tentar acessos sequenciais pode listar (se `ListObjects` estiver liberado, o que não é o default do R2 público).
- **App não chama `/api/profile/*`.** Confirme com grep: nenhum chamada em `frontend/lib/` ou `frontend/components/profile/`. Endpoints permanecem só por inércia.

## Pegadinhas conhecidas

- **Sem cleanup do R2.** [`uploadProfilePhoto`](../../backend/api/controllers/uploadController.js#L6) sobe novo arquivo e atualiza `fotoPerfil`, mas nunca deleta o arquivo antigo do R2. Cada upload deixa um órfão no bucket. README raiz afirma o contrário — **falso**.
- **`/api/profile/*` referencia `req.user.id` sem auth.** Resultado em runtime: `findById(undefined)` retorna `null` → 404. Inofensivo hoje mas reativar o middleware sem refatorar quebra nada — só corrige o paradoxo.
- **`/uploads` é servido como estático** ([`server.js:47`](../../backend/api/server.js#L47)) — apenas o caminho legado. R2 não passa por aqui.
- **Multer em disco vs memória.** [`config/multer.js`](../../backend/api/config/multer.js) usa diskStorage; [`uploadRoutes.js:8`](../../backend/api/routes/uploadRoutes.js#L8) instancia outro multer em memória. Não compartilham config — duas pegadinhas diferentes para erros do mesmo tipo.

## Não coberto

- Frontend (ImagePicker + envio multipart) → [modules/avatar-upload.md](../modules/avatar-upload.md).
- Configuração de credenciais do R2 → [`config/r2.js`](../../backend/api/config/r2.js) + env vars em README.md.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/routes/uploadRoutes.js, backend/api/controllers/uploadController.js, backend/api/routes/profileRoutes.js, backend/api/controllers/profileController.js, backend/api/config/multer.js, backend/api/config/r2.js
