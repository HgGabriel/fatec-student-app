# Plano de Deploy Gratuito — AppFatec

Guia completo, na ordem de execução: **1) backend no Render → 2) APK Android → 3) versão web**. Tudo dentro de camadas gratuitas. Comandos prontos para copiar/colar.

---

## Visão geral dos serviços gratuitos usados

| Componente | Serviço | Free tier (jun/2026) |
|---|---|---|
| Banco de dados | MongoDB Atlas **M0** | 512 MB, grátis para sempre |
| Armazenamento de avatares | Cloudflare **R2** | 10 GB/mês, sem custo de egress |
| Backend | **Render (Free Web Service)** | Grátis (suspende após 15min inativo) |
| Build do APK | **EAS Build** (Expo) | 15 builds Android/mês |
| Hospedagem web | **Firebase Hosting** (Spark) | 10 GB storage + 10 GB transfer/mês (sem cartão) |

> ⚠️ **Zero risco de cobranças inesperadas.** Ao usar o Render no plano gratuito, você não precisa cadastrar cartão de crédito para o backend. O Firebase Hosting (plano Spark) também não exige cartão de crédito e é 100% gratuito dentro do limite de transferência.

---

## Pré-requisitos (uma vez só)

1. Conta no [Render](https://render.com) e repositório do projeto no GitHub.
2. Conta no [Firebase Console](https://console.firebase.google.com) (mesmo login Google).
3. Conta [Expo](https://expo.dev) + EAS CLI: `npm install -g eas-cli` e `eas login`.
4. Node 20 instalado localmente (`node -v`).

---

# Etapa 1 — Backend no Render

O backend vai para o **Render** como um **Web Service** gratuito. A aplicação já está pronta: `server.js` usa `process.env.PORT` e escuta em `0.0.0.0`, e o CORS está aberto (`app.use(cors())`).

## 1.1 Banco de dados — MongoDB Atlas (grátis)

1. Crie um cluster **M0 (Free)** em [mongodb.com/atlas](https://www.mongodb.com/cloud/atlas/register).
2. Em **Database Access**, crie um usuário/senha.
3. Em **Network Access**, libere `0.0.0.0/0` (Render usa IPs dinâmicos no plano gratuito).
4. Copie a connection string: `mongodb+srv://USER:SENHA@cluster.xxxx.mongodb.net/appfatec?retryWrites=true&w=majority`.

## 1.2 Armazenamento — Cloudflare R2 (grátis)

1. No painel Cloudflare → **R2** → crie o bucket `academic-avatars`.
2. Crie um **API Token** (R2) e anote `Account ID`, `Access Key ID`, `Secret Access Key`.
3. Ative **Public access / r2.dev** no bucket e copie a URL pública (`R2_PUBLIC_URL`).

## 1.3 Variáveis de ambiente necessárias

Essas variáveis serão configuradas diretamente no painel do Render, garantindo a segurança dos segredos:

```
NODE_ENV=production
JWT_EXPIRE=1h
MONGODB_URI=...
JWT_SECRET=<string longa e aleatória>
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=academic-avatars
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
```

---

## 1.4 Deploy no Render

1. Faça commit e envie todo o seu código para o seu repositório do **GitHub**.
2. Acesse o [Dashboard do Render](https://dashboard.render.com) e clique em **New +** → **Web Service**.
3. Conecte o repositório do GitHub do **AppFatec**.
4. Configure os seguintes campos na criação do serviço:
   * **Name:** `appfatec-backend` (ou o nome que preferir)
   * **Region:** Escolha a mais próxima (ex: `Oregon (US West)` ou `Ohio (US East)`)
   * **Branch:** `development` (ou a branch principal que estiver usando)
   * **Root Directory:** `backend/api` *(CRÍTICO: aponta exatamente para a pasta da API)*
   * **Runtime:** `Node`
   * **Build Command:** `npm install`
   * **Start Command:** `npm start`
   * **Instance Type:** `Free`
5. Clique em **Advanced** e adicione as variáveis de ambiente listadas na **Etapa 1.3**.
6. Clique em **Create Web Service**.

O Render fará o build e o deploy do seu backend automaticamente. A URL gerada será parecida com:
`https://appfatec-backend.onrender.com`

### Testar a API publicada
Execute o seguinte comando no terminal (ou abra no navegador):

```bash
curl https://seu-app-backend.onrender.com/
# Resposta esperada: {"message":"API do Sistema Acadêmico"}
```

> 🔒 **Segurança das envs.** Como as variáveis de ambiente ficam salvas no painel do Render, não há risco de vazar segredos. Mantenha o arquivo `.env` local no seu `.gitignore` e nunca o envie ao GitHub.

**Anote a URL do backend** (`https://seu-app-backend.onrender.com`) — você vai usá-la nas Etapas 2 e 3.

---

# Etapa 2 — APK Android (EAS Build)

O `eas.json` já tem o perfil `preview` configurado para gerar **APK** (`"buildType": "apk"`). O free tier dá **15 builds Android/mês**.

## 2.1 Apontar o app para o backend de produção

Edite `frontend/.env` e troque a URL local pela URL do backend publicado na Etapa 1:

```env
EXPO_PUBLIC_API_URL=https://seu-app-backend.onrender.com
EXPO_PUBLIC_GEMINI_API_KEY=...
EXPO_PUBLIC_GEMINI_MODEL=gemini-2.5-flash-lite
```

> Como as variáveis usam o prefixo `EXPO_PUBLIC_`, elas são embutidas no bundle **no momento do build**. Defina-as antes de buildar. Para que o EAS as use na nuvem, registre-as também como variáveis de ambiente do projeto: `eas env:create` (ou no painel expo.dev → Project → Environment Variables, perfil `preview`/`production`).

> 🔑 A chave do Gemini fica visível no bundle (decisão intencional do projeto). Para reduzir abuso, restrinja a API key no Google Cloud Console (por app Android / referrer) antes de distribuir o APK publicamente.

## 2.2 Gerar o APK

```bash
cd frontend
npm install -g eas-cli      # se ainda não tiver
eas login

# build do APK (perfil preview já produz .apk)
eas build --platform android --profile preview
```

O build roda na nuvem da Expo (não precisa de Android Studio). Ao terminar, o CLI mostra um link para baixar o `.apk`, que também fica disponível no painel [expo.dev](https://expo.dev) → seu projeto → **Builds**. Instale o APK em qualquer Android (ative "Fontes desconhecidas").

---

# Etapa 3 — Versão Web (export + hospedagem grátis)

O `app.json` já define `"web": { "bundler": "metro", "output": "static" }`, então o Expo gera um site estático — ideal para qualquer host gratuito.

## 3.1 Exportar a build web

Garanta que `frontend/.env` aponta para o backend de produção (igual à Etapa 2.1) e rode:

```bash
cd frontend
npx expo export --platform web
```

Isso gera a pasta **`dist/`** com o site estático.

## 3.2 Hospedagem no Firebase Hosting

O Firebase Hosting oferece hospedagem com HTTPS, domínio `*.web.app` e CDN global grátis. Limites do plano Spark: 10 GB de armazenamento e 10 GB de transferência/mês — sem exigir faturamento ou cartão.

```bash
npm install -g firebase-tools
firebase login
cd frontend
firebase init hosting
#   - "Create a new project" ou "Use an existing project" (use o projeto prj-FatecSiga)
#   - "public directory": dist
#   - "single-page app (rewrite all to /index.html)": Yes
#   - "Set up automatic builds with GitHub?": No (opcional)
#   - NÃO sobrescrever index.html
firebase deploy --only hosting
```

URL final: `https://SEU_PROJECT_ID.web.app` (e também `.firebaseapp.com`).

> 💡 Sempre que atualizar o app, rode `npx expo export -p web` e depois `firebase deploy --only hosting`.

> ⚠️ **CORS:** o backend usa `app.use(cors())` (libera tudo), então a versão web vai conseguir chamar a API sem ajustes. Se um dia restringir o CORS, inclua o domínio web (`*.web.app`) na allowlist do backend.

---

## Ordem final e checklist

1. **Backend** → MongoDB Atlas + R2 prontos → deploy no Render → testar `curl /`.
2. **APK** → `frontend/.env` apontando para a URL do Render → `eas build -p android --profile preview` → baixar `.apk`.
3. **Web** → `npx expo export -p web` → `firebase init hosting` (1ª vez) → `firebase deploy --only hosting` → abrir `https://PROJECT_ID.web.app`.

Checklist de custo zero:
- [ ] Root Directory configurado como `backend/api` no Render.
- [ ] Cluster MongoDB no plano **M0**.
- [ ] Bucket Cloudflare R2 no plano gratuito.
- [ ] API key do Gemini restrita por app/referrer.

---

## Fontes (verificadas em jun/2026)

- Render Free Tier limits: https://render.com/pricing
- EAS Build (15 builds Android/mês): https://expo.dev/pricing
- Firebase Hosting Spark (10 GB + 10 GB/mês): https://firebase.google.com/docs/hosting/usage-quotas-pricing
- MongoDB Atlas M0: https://www.mongodb.com/pricing
- Cloudflare R2 free tier: https://developers.cloudflare.com/r2/pricing/
