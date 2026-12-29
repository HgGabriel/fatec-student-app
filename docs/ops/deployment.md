# Ops — Deployment

**Escopo:** Both
**Arquivos primários:** [`backend/api/app.yaml`](../../backend/api/app.yaml), [`backend/api/Dockerfile`](../../backend/api/Dockerfile), [`backend/docker-compose.yml`](../../backend/docker-compose.yml), [`frontend/eas.json`](../../frontend/eas.json)

## Resumo

Backend deploy: **Google App Engine (Standard)** com runtime Node 20. Frontend distribuição: **EAS Build** para APK (preview) / AAB (production). Sem CI/CD — deploy é manual (`npm run deploy` no backend; `eas build` no frontend).

## Backend — Google App Engine

### Trigger

Manual:
```bash
cd backend/api
npm run deploy   # = gcloud app deploy app.yaml --quiet
```

### Config — [`app.yaml`](../../backend/api/app.yaml)

| Campo | Valor | Observação |
|---|---|---|
| `runtime` | `nodejs20` | |
| `instance_class` | `F1` | Free tier — 28h/dia grátis |
| `automatic_scaling.min_instances` | `0` | Cold start aceitável |
| `automatic_scaling.max_instances` | `2` | Cap baixo para evitar custos |
| `handlers[0].secure` | `always` | Força HTTPS |

### Env vars

Definidas inline em `env_variables` do [`app.yaml`](../../backend/api/app.yaml). O arquivo fica fora do git; use [`app.yaml.example`](../../backend/api/app.yaml.example) como modelo.

### Pré-requisitos

- Conta GCP + projeto criado.
- `gcloud` CLI autenticado.
- Permissão `roles/appengine.deployer` ou superior.

## Backend — Dev local

```bash
cd backend
docker-compose up --build   # primeira vez
docker-compose up           # depois
```

Sobe container Node + (se configurado) Mongo. Servidor escuta em `0.0.0.0:3000` ([`server.js:71`](../../backend/api/server.js#L71)) — acessível pelo dispositivo físico na mesma rede via IP local.

Alternativa direta: `cd backend/api && npm run dev` (node --watch).

## Frontend — EAS Build

### Perfis ([`frontend/eas.json`](../../frontend/eas.json))

| Perfil | Distribuição | Android |
|---|---|---|
| `development` | `internal` | dev client |
| `preview` | `internal` | APK |
| `production` | (default store) | AAB |

```bash
cd frontend
eas build --platform android --profile preview      # APK testável
eas build --platform android --profile production   # AAB para Play Store
```

iOS não configurado no [`eas.json`](../../frontend/eas.json).

### Frontend — Dev local

```bash
cd frontend
npm run dev    # = expo start -c (limpa cache)
```

Atalho `a` → Android emulator, `i` → iOS simulator, `w` → web, QR code → Expo Go em dispositivo físico.

## Pegadinhas conhecidas

- **`EXPO_PUBLIC_API_URL` precisa do IP da máquina para Expo Go em device físico** — `localhost` não funciona. Ver [`README.md`](../../README.md).
- **Notificações Push não funcionam no Expo Go (SDK 53+)** — A funcionalidade de notificações push remotas foi removida do app padrão **Expo Go** a partir do SDK 53. Para testá-las, é necessário utilizar builds de desenvolvimento (`npx expo run:android` / `run:ios` ou através de builds de desenvolvimento do EAS).
- **EAS Build é em nuvem (gratuito até quota).** Pode demorar dezenas de minutos em horário de pico.
- **App Engine F1 hiberna depois de N minutos sem requisições.** Primeira request após dormir tem latência alta (cold start de 5–10s). Não confundir com bug.
- **Mongo Atlas free tier** (referenciado em [`app.yaml:16`](../../backend/api/app.yaml#L16)) tem cap de conexões — em produção real, isso aperta rápido.
- **Sem rollback automatizado.** `gcloud app versions list` + `gcloud app services set-traffic` é o caminho manual.
- **Frontend `npm run clean`** chama `rm -rf` (POSIX). Em Windows puro, falha — usar Git Bash ou WSL.

## Não coberto

- Pipeline CI/CD → **inexistente**.
- Provisionamento de Mongo/R2 → fora do escopo do repo.
- Migrações de schema → não há sistema; mudanças de model são aplicadas direto.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** backend/api/app.yaml, backend/api/package.json, backend/docker-compose.yml (referenciado), frontend/eas.json, frontend/package.json
