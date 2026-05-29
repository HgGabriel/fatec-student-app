# Guia de Execução do Projeto (Local e Mobile)

Siga este passo a passo para rodar o projeto e acessá-lo pelo celular na mesma rede Wi-Fi.

## 1. Descobrir seu IP Local

O seu IP local identificado é: **192.168.18.5**

## 2. Configurar o Backend (API)

1. Abra o terminal na pasta `backend/api`.
2. Certifique-se de que as dependências estão instaladas (`npm install`).
3. Inicie o servidor:
   ```bash
   node server.js
   ```
   _Deve aparecer: "Servidor rodando na porta 3000"_

## 3. Configurar o Frontend (App)

1. Abra o arquivo `frontend/.env`.
2. Altere a variável `EXPO_PUBLIC_API_URL` para apontar para o seu IP local:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.18.5:3000
   ```
   _Isso permite que tanto o seu celular quanto o computador encontrem a API._

## 4. Rodar o Frontend

1. Abra um novo terminal na pasta `frontend`.
2. Inicie o Expo (recomendado usar sem tunnel para rede local, pois é mais rápido):
   ```bash
   npx expo start
   ```
   _Se tiver problemas de conexão, tente `npx expo start --tunnel`._

## 5. Acessar pelo Celular

1. Certifique-se de que seu celular está conectado na **mesma rede Wi-Fi** que o computador.
2. Abra o app **Expo Go** no Android ou a Câmera no iOS.
3. Escaneie o QR Code que apareceu no terminal.
4. O app deve carregar e conseguir fazer login.

> [!WARNING]
> **Push Notifications no Expo Go (SDK 53+):** A funcionalidade de notificações push remotas (usando `expo-notifications`) foi removida do app padrão **Expo Go** a partir do SDK 53 (o projeto usa o SDK 54). Para testar o recebimento de notificações push no dispositivo físico, você precisará gerar e instalar um **development build** (build de desenvolvimento) do app. Consulte a seção de builds de desenvolvimento em [README.md](./README.md#fazer-um-development-build-para-testar-push-notifications) ou a [documentação do Expo](https://docs.expo.dev/develop/development-builds/introduction/).


## 6. Acessar pela Web (Computador)

1. No terminal do Expo, pressione a tecla `w`.
2. O navegador abrirá em `http://localhost:8081`.
3. Como ambos (Front e Back) estão em HTTP, o login funcionará normalmente.

---

### Solução de Problemas Comuns

**Erro: "Network Error" ou "Erro de Conexão" no Celular**

- Verifique se o Firewall do Windows não está bloqueando o Node.js.
- Tente desativar temporariamente o Firewall para testar.
- Se não funcionar, use o modo túnel: `npx expo start --tunnel`.

**Erro: "Mixed Content" na Web**

- Isso acontece se você acessar o Front via HTTPS (ex: túnel) e a API via HTTP.
- **Solução:** Acesse o Front via `http://localhost:8081` (pressionando `w` no terminal) em vez do link do túnel.
