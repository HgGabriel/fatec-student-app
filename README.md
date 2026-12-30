# AppFatec - Sistema de Gestão Acadêmica Mobile

**[Abrir a demo](https://appfatec-demo.vercel.app)**: roda no navegador, sem login e com dados de exemplo.

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Arquitetura](#arquitetura)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Configuração](#instalação-e-configuração)
- [Como Executar](#como-executar)
- [Deploy em Produção](#deploy-em-produção)
- [Como Testar](#como-testar)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Funcionalidades Implementadas](#funcionalidades-implementadas)
- [Integração Backend-Frontend](#integração-backend-frontend)
- [Serviços Externos e Integrações](#serviços-externos-e-integrações)
- [Documentação Adicional](#documentação-adicional)
- [Segurança](#segurança)
- [Próximas Funcionalidades](#próximas-funcionalidades)
- [Status do Projeto](#status-do-projeto)

---

## 🎯 Sobre o Projeto

O **AppFatec** é um sistema completo de gestão acadêmica desenvolvido para alunos da FATEC, composto por:

- **Aplicativo Mobile** (`frontend`): Aplicativo React Native com Expo para estudantes acessarem suas informações acadêmicas
- **Backend API** (`backend`): API RESTful Node.js/Express com MongoDB para gerenciar dados acadêmicos e integração com serviços externos

Projeto feito em grupo na Fatec, com todo o código escrito por Hiago Gabriel.

### Objetivo

Fornecer aos estudantes da FATEC uma experiência mobile moderna e intuitiva para:

- Consultar notas parciais (P1, P2, Trabalhos) e médias por disciplina
- Acompanhar frequência e faltas em tempo real
- Visualizar disciplinas, professores e detalhes de cada matéria
- Gerenciar calendário de atividades acadêmicas (provas, trabalhos, seminários)
- Acessar assistente de IA integrado (Gemini AI) para suporte acadêmico personalizado
- Visualizar perfil acadêmico com progresso do curso e estatísticas
- Upload e gerenciamento de foto de perfil com armazenamento em nuvem (Cloudflare R2)
- Acompanhar notícias e avisos acadêmicos através de carrossel interativo

### Problema Resolvido

O sistema SIGA tradicional não é otimizado para dispositivos móveis, resultando em:

- Navegação complexa e lenta
- Falta de notificações em tempo real
- Interface desatualizada
- Dificuldade para consultas rápidas

O SIGA FATEC Mobile resolve esses problemas com uma interface nativa, rápida e intuitiva.

---

## 🏗️ Arquitetura

### Visão Geral

```
┌─────────────────────────────────────────┐
│   AppFatec Mobile (React Native + Expo) │
│   - TypeScript                          │
│   - NativeWind (Tailwind CSS)           │
│   - React Native Reanimated (Animações) │
└─────────────┬───────────────────────────┘
              │ HTTPS/REST
              │ JWT Authentication
┌─────────────▼───────────────────────────┐
│   Backend API (Node.js + Express)       │
│   - JWT Authentication                  │
│   - MongoDB (Mongoose ODM)              │
│   - Multer (Upload de arquivos)         │
└──────┬──────────────┬───────────────────┘
       │              │
       │              └─────────────────────────┐
       │                                        │
┌──────▼──────────────────┐    ┌──────────────▼──────────────┐
│   MongoDB Atlas         │    │   Serviços Externos         │
│   - Users (Students)    │    │   ┌──────────────────────┐  │
│   - Courses             │    │   │  Google Gemini AI    │  │
│   - Subjects            │    │   │  (Chat Assistant)    │  │
│   - Activities          │    │   └──────────────────────┘  │
└─────────────────────────┘    │   ┌──────────────────────┐  │
                               │   │  Cloudflare R2       │  │
                               │   │  (Profile Photos)    │  │
                               │   └──────────────────────┘  │
                               └─────────────────────────────┘
```

### Arquitetura em Camadas

**Frontend (Mobile)**:

- **Camada de Apresentação**: Screens e Components (React Native)
- **Camada de Serviços**: API Service, Auth Service
- **Camada de Estado**: Custom Hooks (useStudent, useActivities)

**Backend (API)**:

- **Camada de Rotas**: Express Routes
- **Camada de Middleware**: Auth, Error Handling
- **Camada de Controllers**: Business Logic
- **Camada de Modelos**: Mongoose Models

---

## 🚀 Tecnologias Utilizadas

### Frontend (AppFatec Mobile)

| Tecnologia              | Versão  | Propósito                               |
| ----------------------- | ------- | --------------------------------------- |
| React Native            | 0.81.4  | Framework mobile multiplataforma        |
| Expo                    | 54.0.0  | Plataforma de desenvolvimento mobile    |
| TypeScript              | 5.9.2   | Tipagem estática                        |
| NativeWind              | 4.2.1   | Tailwind CSS para React Native          |
| Expo Router             | 6.0.12  | Navegação baseada em arquivos           |
| Axios                   | 1.13.2  | Cliente HTTP para comunicação com API   |
| React Native Reanimated | 4.1.1   | Animações de alta performance           |
| Moti                    | 0.30.0  | Biblioteca de animações declarativas    |
| AsyncStorage            | 2.2.0   | Armazenamento local persistente         |
| Lucide React Native     | 0.545.0 | Biblioteca de ícones                    |
| Expo Image Picker       | 17.0.8  | Seleção de imagens da câmera/galeria    |
| React Native Markdown   | 7.0.2   | Renderização de Markdown (chat com IA)  |
| React Native Mask Input | 1.2.3   | Máscaras de input (CPF, telefone)       |
| React Navigation Drawer | 7.5.9   | Navegação lateral (drawer)              |
| Expo Linear Gradient    | 15.0.7  | Gradientes lineares                     |
| @rn-primitives/\*       | 1.2.0   | Componentes UI primitivos (shadcn-like) |

### Backend (API Node.js)

| Tecnologia | Versão  | Propósito                                 |
| ---------- | ------- | ----------------------------------------- |
| Node.js    | 20.x    | Runtime JavaScript                        |
| Express.js | 4.18.2  | Framework web para API REST               |
| MongoDB    | Cloud   | Banco de dados NoSQL (MongoDB Atlas)      |
| Mongoose   | 7.0.3   | ODM (Object Data Modeling) para MongoDB   |
| JWT        | 9.0.0   | Autenticação via tokens                   |
| Bcrypt.js  | 2.4.3   | Hash de senhas                            |
| Multer     | 1.4.5   | Middleware para upload de arquivos        |
| AWS SDK S3 | 3.940.0 | Cliente S3 (integração com Cloudflare R2) |
| CORS       | 2.8.5   | Controle de requisições cross-origin      |
| Dotenv     | 16.0.3  | Gerenciamento de variáveis de ambiente    |

---

## 📦 Pré-requisitos

### Para o Frontend (Mobile)

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **npm** ou **yarn**
- **Expo Go** app no seu smartphone ([iOS](https://apps.apple.com/app/expo-go/id982107779) | [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)) (para visualização básica de UI)
- **Development Build** ou emuladores nativos configurados (necessário para testar a funcionalidade de notificações push remotas, já que o Expo Go não suporta mais push notifications a partir do SDK 53)

### Para o Backend

- **Docker** e **Docker Compose** ([Download](https://www.docker.com/products/docker-desktop/))
- **Git** ([Download](https://git-scm.com/))

---

## ⚙️ Instalação e Configuração

### 1. Clone o Repositório

```bash
git clone <url-do-repositorio>
cd <nome-do-repositorio>
```

### 2. Configuração do Backend

#### 2.1. Navegue até a pasta do backend

```bash
cd siga-backend
```

#### 2.2. Configure as variáveis de ambiente

O arquivo `.env` já existe em `backend/api/.env` com as seguintes configurações:

```env
MONGODB_URI=mongodb+srv://<USER>:<PASSWORD>@<CLUSTER>.mongodb.net/<DATABASE>
JWT_SECRET=<JWT_SECRET>
```

> **Nota**: Para produção, altere o `JWT_SECRET` para um valor mais seguro.

#### 2.3. Inicie os containers Docker

```bash
docker-compose up --build
```

Aguarde até ver as mensagens:

```
backend_app | Servidor rodando na porta 3000
backend_app | MongoDB conectado com sucesso
```

**Serviços disponíveis**:

- Backend API: `http://localhost:3000`
- MongoDB: `localhost:27017`

#### 2.4. Crie o primeiro administrador

As rotas de admin exigem o login de outro admin, então o primeiro é criado por script. Adicione ao `.env`:

```env
ADMIN_NOME=<nome>
ADMIN_CPF=<cpf>
ADMIN_EMAIL=<email>
ADMIN_SENHA=<senha com 8 caracteres ou mais>
```

E rode, em `backend/api`:

```bash
npm install
npm run create-admin
```

Depois apague `ADMIN_SENHA` do `.env`.

### 3. Configuração do Frontend (Mobile)

#### 3.1. Abra um novo terminal e navegue até a pasta do frontend

```bash
cd fatec-react-native
```

#### 3.2. Instale as dependências

```bash
npm install
```

#### 3.3. Configure as variáveis de ambiente

Crie um arquivo `.env` baseado no `.env.example`:

```bash
cp .env.example .env
```

Edite o arquivo `.env`:

```env
# Para desenvolvimento local (backend rodando no Docker)
EXPO_PUBLIC_API_URL=http://localhost:3000

# Para testar em dispositivo físico, use o IP da sua máquina
# EXPO_PUBLIC_API_URL=http://192.168.1.100:3000
```

> **Importante**: Se você for testar no Expo Go em um dispositivo físico, substitua `localhost` pelo IP local da sua máquina (ex: `192.168.1.100`).

---

## 🎮 Como Executar

### Backend

Se ainda não estiver rodando:

```bash
cd siga-backend
docker-compose up
```

Para parar os containers:

```bash
docker-compose down
```

Para reconstruir após mudanças:

```bash
docker-compose up --build
```

### Frontend (Mobile)

#### Opção 1: Expo Go (Recomendado para desenvolvimento)

```bash
cd fatec-react-native
npm run dev
```

Isso abrirá o Expo DevTools. Você pode:

- Escanear o QR code com o app **Expo Go** no seu smartphone
- Pressionar `a` para abrir no emulador Android
- Pressionar `i` para abrir no simulador iOS (apenas Mac)
- Pressionar `w` para abrir no navegador web

#### Opção 2: Emuladores

**Android**:

```bash
npm run android
```

**iOS** (apenas Mac):

```bash
npm run ios
```

**Web**:

```bash
npm run web
```

#### Opção 3: Development Build (Obrigatório para Push Notifications)

A partir do Expo SDK 53 (o projeto usa SDK 54), a funcionalidade de notificações push remotas não pode ser executada ou testada dentro do app padrão **Expo Go**. Para testar o fluxo de notificações push, você deve criar e rodar um **development build**:

1. **Instale as dependências necessárias**:
   ```bash
   cd frontend
   npx expo install expo-dev-client
   ```

2. **Execute e compile o build de desenvolvimento localmente**:
   - Para **Android** (requer Android Studio / Android SDK configurado):
     ```bash
     npx expo run:android
     ```
   - Para **iOS** (requer macOS e Xcode):
     ```bash
     npx expo run:ios
     ```

Isso irá compilar os códigos nativos do projeto e gerar uma versão customizada do cliente Expo que suporta `expo-notifications` nativamente, instalando-a no seu dispositivo físico conectado ou emulador.

---

## 🚀 Deploy em Produção

### Backend - Google App Engine

O backend está configurado para deploy no **Google Cloud App Engine** (Standard Environment).

**Pré-requisitos**:

- Conta no Google Cloud Platform
- Google Cloud SDK instalado e autenticado
- Projeto criado no GCP

**Configurar variáveis de ambiente**:

Edite o arquivo `backend/api/app.yaml` com suas variáveis:

```yaml
env_variables:
  MONGODB_URI: "sua_mongodb_uri"
  JWT_SECRET: "seu_jwt_secret"
  R2_ACCOUNT_ID: "seu_account_id"
  # ... outras variáveis
```

**Deploy**:

```bash
cd backend/api
npm run deploy
# ou
gcloud app deploy app.yaml --quiet
```

**URL de produção**: O backend ficará disponível em `https://[PROJECT_ID].appspot.com`

**Atualizar frontend**:

Após o deploy, atualize o `.env` do frontend com a URL do backend em produção:

```env
EXPO_PUBLIC_API_URL=https://seu-projeto.appspot.com
```

### Frontend - Build Android (APK)

O aplicativo pode ser buildado para Android usando **Expo Application Services (EAS)**.

**Pré-requisitos**:

- Conta no Expo
- EAS CLI instalado: `npm install -g eas-cli`

**Login no EAS**:

```bash
eas login
```

**Configurar build**:

O arquivo `eas.json` já está configurado:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

**Build APK (para testes)**:

```bash
cd frontend
eas build --platform android --profile preview
```

**Build AAB (para Google Play Store)**:

```bash
eas build --platform android --profile production
```

O build será feito na nuvem e o download do APK/AAB estará disponível no painel do EAS.

---

## 🧪 Como Testar

### Testes do Backend

Os testes usam um MongoDB de verdade. Copie o arquivo de exemplo e preencha com um banco só de testes:

```bash
cd backend/api
cp .env.test.example .env.test
npm test
```

Os testes incluem:

- Testes de integração dos endpoints
- Validação de autenticação JWT
- Cálculos de dados agregados (média, frequência)
- Mapeamento de campos

### Testes do Frontend

```bash
cd fatec-react-native
npm test
```

Para executar em modo watch:

```bash
npm run test:watch
```

Para gerar relatório de cobertura:

```bash
npm run test:coverage
```

Os testes incluem:

- Testes unitários dos serviços de API
- Testes dos custom hooks (useStudent, useActivities)
- Testes de componentes React Native
- Tratamento de erros e estados de carregamento

### Teste Manual End-to-End

1. **Inicie o backend**:

   ```bash
   cd backend
   docker-compose up
   ```

2. **Inicie o frontend**:

   ```bash
   cd frontend
   npm run dev
   ```

3. **Teste o fluxo completo**:
   - Abra o app no Expo Go
   - Faça login com credenciais de teste
   - Navegue pelas telas: Dashboard, Disciplinas, Notas, Presença
   - Verifique se os dados são carregados corretamente
   - Teste estados de erro (desconecte o backend)

---

## 📁 Estrutura do Projeto

### Frontend (fatec-react-native)

```
frontend/
├── app/                      # Rotas do Expo Router
│   ├── (app)/               # Grupo de rotas autenticadas
│   │   ├── _layout.tsx      # Drawer Navigator
│   │   ├── dashboard.tsx    # Tela principal
│   │   └── disciplinas.tsx  # Lista de disciplinas
│   ├── _layout.tsx          # Layout raiz
│   └── index.tsx            # Tela de login
├── components/              # Componentes reutilizáveis
│   └── ui/                  # Componentes UI (Card, Button, etc.)
├── hooks/                   # Custom Hooks
│   ├── useStudent.ts        # Hook para dados do estudante
│   └── useActivities.ts     # Hook para atividades
├── lib/                     # Bibliotecas e utilitários
│   ├── api.ts              # Serviço de API
│   └── auth.ts             # Serviço de autenticação
├── types/                   # Definições TypeScript
│   └── student.ts          # Tipos de dados do estudante
├── data/                    # Dados mockados (desenvolvimento)
│   ├── mockStudent.ts
│   └── mockActivities.ts
├── .env                     # Variáveis de ambiente
├── .env.example            # Exemplo de configuração
├── package.json            # Dependências
└── tsconfig.json           # Configuração TypeScript
```

### Backend (siga-backend)

```
backend/
├── api/
│   ├── config/             # Configurações (DB, etc.)
│   ├── controllers/        # Lógica de negócios
│   │   ├── studentController.js
│   │   └── activityController.js
│   ├── middlewares/        # Middlewares (auth, error)
│   │   └── auth.js
│   ├── models/             # Modelos Mongoose
│   │   ├── User.js
│   │   ├── Course.js
│   │   ├── Subject.js
│   │   └── Activity.js
│   ├── routes/             # Rotas da API
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   └── activityRoutes.js
│   ├── .env                # Variáveis de ambiente
│   ├── Dockerfile          # Dockerfile do backend
│   ├── package.json        # Dependências
│   └── server.js           # Ponto de entrada
└── docker-compose.yml      # Orquestração dos serviços
```

### API Tester (ferramenta interna de dev)

```
api-tester/
├── src/
│   ├── lib/                # apiFetch + dataGenerator
│   ├── context/            # AuthContext (JWT via localStorage)
│   ├── components/         # AppShell, DebugConsole, ResponsePanel
│   └── modules/            # Login, Users, Courses, Subjects, Activities, Student, Upload
├── .env.local              # VITE_API_BASE_URL=http://localhost:3000/api
└── package.json
```

**Como executar**:

```bash
cd api-tester
npm run dev      # Abre em http://localhost:5173
```

Requer o backend rodando em `http://localhost:3000`.

---

## ✨ Funcionalidades Implementadas

### Frontend (Mobile)

#### 🔐 Autenticação

- Login com CPF (com máscara) e senha
- Validação de campos em tempo real
- Armazenamento seguro de token JWT no AsyncStorage
- Proteção de rotas autenticadas
- Tratamento de erros com mensagens amigáveis

#### 📊 Dashboard (Tela Inicial)

- **Cabeçalho Estilizado**: Gradiente institucional FATEC com saudação personalizada
- **Cartões de Estatísticas**:
  - Média geral do aluno
  - Taxa de frequência
  - Total de faltas
  - Progresso do curso (%)
- **Timeline de Atividades**: Próximas 5 atividades com ícones e cores por tipo
- **Carrossel de Notícias**: Auto-scroll de notícias acadêmicas com indicador de posição
- **Widget de Calendário**: Prévia do mês atual com atividades destacadas
- Pull-to-refresh para atualizar dados

#### 📚 Disciplinas

- **Lista de Disciplinas**: Cartões com nome, código, professor
- **Detalhes da Disciplina**: Tela completa ao clicar com:
  - Informações básicas (nome, código, professor, CH)
  - Seção de **Ementa**: Descrição expandível da disciplina
  - Seção de **Horários**: Lista de dias/horários das aulas
  - Seção de **Materiais**: Links para materiais didáticos
  - Seção de **Notas**: Visualização customizada de P1, P2, Trabalhos, P3
  - Seção de **Frequência**: Gráfico visual de presença/faltas
- Navegação fluida entre lista e detalhes

#### 📝 Notas

- **Lista de Notas por Disciplina**: Cards com notas parciais
- Visualização de:
  - P1 (Prova 1)
  - P2 (Prova 2)
  - T (Trabalhos)
  - P3 (Prova Substitutiva/Final)
- Cálculo automático de média por disciplina
- Indicadores visuais de status (aprovado/reprovado/em andamento)
- Cabeçalho estilizado com descrição da tela

#### 👥 Presença/Frequência

- **Lista de Frequência por Disciplina**
- Cards com:
  - Taxa de frequência (%)
  - Total de aulas
  - Total de faltas
  - Barra de progresso visual
- Indicador de situação (Ok/Alerta/Crítico)
- Cabeçalho estilizado com descrição

#### 👤 Perfil

- **Foto de Perfil**:
  - Visualização da foto de perfil (avatar)
  - Upload via câmera ou galeria
  - Integração com Cloudflare R2 para armazenamento
  - Loading state durante upload
- **Informações Institucionais**:
  - Nome completo
  - RA (Registro Acadêmico)
  - Email institucional
  - Curso
- **Resumo Acadêmico**:
  - Total de disciplinas
  - Média geral
  - Taxa de frequência
- **Progresso do Curso**: Barra de progresso visual (%)
- Botão de logout
- Pull-to-refresh

#### 📅 Calendário de Atividades

- **Calendário Mensal** estilizado
- **Lista de Atividades Agrupadas**:
  - Atividades de hoje
  - Atividades desta semana
  - Atividades deste mês
  - Atividades futuras
- **Types de Atividades**:
  - Provas (ícone de arquivo)
  - Trabalhos (ícone de clipboard)
  - Seminários (ícone de microfone)
- Accordion expansível para cada grupo
- Ícones e cores personalizados por tipo
- Informações: título, disciplina, data, horário

#### 🤖 Chat com IA (Gemini AI)

- **Assistente Virtual Acadêmico**
- Integração com Google Gemini 3.1 Flash Lite
- **Funcionalidades**:
  - Chat em tempo real
  - Contexto personalizado do aluno (nome, curso, disciplinas, notas, frequência)
  - Respostas focadas em suporte acadêmico
  - Renderização de Markdown nas respostas
  - Histórico de mensagens (não persistido - limpa ao fechar)
  - Estados de loading durante processamento
  - Tratamento de erros com mensagens amigáveis
- **Restrições da IA**:
  - Responde apenas sobre tópicos acadêmicos
  - Usa dados do perfil do aluno para personalização
  - Redireciona perguntas off-topic para contexto acadêmico

#### 🎨 Interface & UX

- **Tema Institucional FATEC**:
  - Cores primárias: Vermelho (#d71921) e tons de cinza
  - Design "Clean Material You + Academic Minimalism"
  - Gradientes sutis em headers
- **Navegação**:
  - Drawer lateral customizado com informações do aluno
  - Bottom bar com 5 itens principais
  - Navegação por arquivo (Expo Router)
- **Componentes Reutilizáveis**:
  - PageHeader: Cabeçalho estilizado para cada tela
  - Cards diversos (GradeCard, AttendanceCard, ActivityCard, etc.)
  - Accordions, Avatars, Badges, Progress bars
- **Animações**:
  - Transições suaves (Reanimated)
  - Micro-animações (Moti)
  - Loading states
  - Pull-to-refresh
- **Ícones**: Lucide React Native (biblioteca moderna)
- **SafeArea**: Suporte para notches e bordas arredondadas

---

### Backend (API)

#### 🔐 Autenticação

**Endpoint**: `/api/auth`

- `POST /api/auth/login` - Login de usuário
  - Body: `{ cpf, senha }`
  - Retorna: Token JWT + dados básicos do usuário
  - Validação de CPF e senha
  - Hash bcrypt para senhas
  - Token com expiração configurável

#### 👨‍🎓 Estudantes

**Endpoint**: `/api/student`

- `GET /api/student` - Dados completos do estudante autenticado

  - Headers: `Authorization: Bearer <token>`
  - Retorna: Perfil completo com:
    - Informações pessoais (nome, RA, email, foto)
    - Curso e progresso
    - Disciplinas matriculadas
    - Notas de todas as disciplinas (P1, P2, T, P3)
    - Frequência por disciplina
    - Média geral calculada
    - Taxa de frequência geral
    - Total de faltas
  - Cálculos automáticos de agregação
  - Mapeamento de campos para formato frontend

- `GET /api/student/all` - Listar todos os estudantes, sem CPF (admin)
- `POST /api/student` - Criar novo estudante (admin)
- `PUT /api/student/:id` - Atualizar estudante (admin)
- `DELETE /api/student/:id` - Deletar estudante (admin)

#### 📋 Atividades

**Endpoint**: `/api/activities`

- `GET /api/activities` - Lista de atividades do estudante autenticado

  - Headers: `Authorization: Bearer <token>`
  - Retorna array de atividades com:
    - Título
    - Disciplina
    - Data e horário
    - Tipo (exam, assignment, seminar)
    - Status

- `POST /api/activities` - Criar nova atividade

  - Body: `{ title, subject, date, time, type }`
  - Associada automaticamente ao usuário autenticado

- `PUT /api/activities/:id` - Atualizar atividade

  - Body: Campos a atualizar
  - Apenas o criador pode atualizar

- `DELETE /api/activities/:id` - Deletar atividade
  - Apenas o criador pode deletar

#### 📸 Upload de Arquivos

**Endpoint**: `/api/upload`

- `POST /api/upload/avatar` - Upload de foto de perfil
  - Headers: `Authorization: Bearer <token>`
  - Body: FormData com campo `photo` (multipart/form-data)
  - Validações:
    - Tamanho máximo: 5MB
    - Formatos aceitos: image/\*
  - Processo:
    - Upload para Cloudflare R2 (S3-compatible)
    - Geração de URL pública
    - Atualização do campo `fotoPerfil` no usuário
    - Remoção da foto antiga (se existir)
  - Retorna: URL da nova foto

**Endpoint**: `/api/profile` (legacy - mantido para compatibilidade)

- `POST /api/profile/photo` - Upload de foto (método alternativo)
- `GET /api/profile/photo` - Obter foto de perfil
- `DELETE /api/profile/photo` - Deletar foto de perfil

#### 📚 Cursos

**Endpoint**: `/api/courses`

- `GET /api/courses` - Listar todos os cursos
  - Retorna: Array de cursos com nome, código, duração
- `POST /api/courses` - Criar novo curso (admin)
  - Body: `{ nome, codigo, duracao, descricao }`

#### 📖 Disciplinas

**Endpoint**: `/api/subjects`

- `GET /api/subjects` - Listar todas as disciplinas
  - Retorna: Array de disciplinas com nome, código, CH
- `POST /api/subjects` - Criar nova disciplina (admin)
  - Body: `{ nome, codigo, cargaHoraria, curso }`

#### 👨‍💼 Administração

**Endpoint**: `/api/admin`

- `POST /api/admin` - Criar conta de administrador
  - Body: `{ cpf, senha, nome, email }`
  - Cria usuário com role "admin"
- `DELETE /api/admin` - Deletar conta de administrador
  - Body: `{ cpf }`

As duas rotas exigem o login de um admin: sem token a resposta é 401, e com o login de um aluno ou professor, 403.

#### 🛡️ Middlewares

- **auth.js**: Validação de token JWT

  - Verifica token no header Authorization
  - Extrai userId do token
  - Anexa em `req.user.id` para uso nas rotas

- **requireRole.js**: Restringe a rota a um ou mais papéis

  - Lê o papel do banco a cada requisição
  - Responde 403 quando o papel não é aceito

- **errorHandler.js**: Tratamento centralizado de erros
  - Captura erros de validação do Mongoose
  - Formata respostas de erro
  - Logging de erros

#### 📊 Modelos de Dados (MongoDB)

**User** (Estudantes, Professores, Admins):

- Campos: cpf, senha, nome, email, ra, curso, fotoPerfil, role
- Arrays embedded: materias (com notas e presença)
- Validações: CPF válido, email único, senha hasheada
- Métodos: comparePassword()

**Course**:

- Campos: nome, codigo, duracao, descricao

**Subject** (Disciplinas):

- Campos: nome, codigo, cargaHoraria, curso (ref), ementa, professor

**Activity**:

- Campos: titulo, disciplina, data, hora, tipo, usuario (ref)
- Types: exam, assignment, seminar

---

---

## 🔗 Integração Backend-Frontend

### Fluxo de Autenticação

1. Usuário insere CPF e senha no app
2. App envia `POST /api/auth/login`
3. Backend valida credenciais e retorna JWT token
4. App armazena token no AsyncStorage
5. Todas as requisições subsequentes incluem token no header `Authorization: Bearer <token>`

### Fluxo de Dados do Estudante

1. App envia `GET /api/student` com token JWT
2. Backend valida token e extrai user ID
3. Backend busca dados do usuário no MongoDB
4. Backend calcula dados agregados:
   - Média geral de todas as disciplinas
   - Taxa de frequência geral
   - Total de faltas
5. Backend mapeia campos do banco para formato do frontend
6. App recebe JSON e atualiza UI

### Formato de Resposta da API

**GET /api/student**:

```json
{
  "name": "João Silva Santos",
  "ra": "0050482311001",
  "email": "joao.santos@fatec.sp.gov.br",
  "profilePhoto": "url",
  "courseProgress": 68,
  "courseName": "Análise e Desenvolvimento de Sistemas",
  "averageGrade": 8.2,
  "attendanceRate": 95.5,
  "totalAbsences": 11,
  "totalSubjects": 5,
  "subjects": [...]
}
```

**GET /api/activities**:

```json
[
  {
    "id": "507f1f77bcf86cd799439011",
    "title": "Prova P3 - Programação Web",
    "subject": "Programação Web",
    "date": "2025-10-13",
    "type": "exam"
  }
]
```

---

## 🌐 Serviços Externos e Integrações

### Google Gemini AI

O aplicativo integra o **Google Gemini 3.1 Flash Lite** para fornecer um assistente virtual acadêmico personalizado.

**Configuração**:

```env
EXPO_PUBLIC_GEMINI_API_KEY=sua_api_key
EXPO_PUBLIC_GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent
```

**Características**:

- Contexto personalizado com dados do aluno (nome, curso, disciplinas, notas, frequência)
- Respostas focadas em suporte acadêmico
- Renderização de Markdown para formatação rica
- Timeout configurável (30 segundos)
- Tratamento robusto de erros (timeout, network, rate limit)
- Histórico de conversação (não persistido)

**Prompt System**:

- Restriciona respostas a tópicos acadêmicos
- Utiliza dados do perfil do aluno para personalização
- Redireciona perguntas off-topic para contexto educacional

**Rate Limits**:

- Implementa tratamento de erro 429 (Rate Limit)
- Mensagens de erro amigáveis para o usuário

### Cloudflare R2

Armazenamento de objetos S3-compatível usado para **fotos de perfil** dos usuários.

**Configuração do Backend**:

```env
R2_ACCOUNT_ID=seu_account_id
R2_ACCESS_KEY_ID=sua_access_key
R2_SECRET_ACCESS_KEY=sua_secret_key
R2_BUCKET_NAME=academic-avatars
R2_PUBLIC_URL=https://pub-xyz.r2.dev
```

**Características**:

- Upload via API S3-compatible com AWS SDK
- URLs públicas para acesso direto às imagens
- Validação de tipo de arquivo (apenas imagens)
- Limite de tamanho: 5MB
- Remoção automática de fotos antigas ao fazer novo upload
- Integração com Multer para processamento de multipart/form-data

**Processo de Upload**:

1. Frontend envia foto via FormData (POST /api/upload/avatar)
2. Multer processa o arquivo em memória
3. Backend valida tipo e tamanho
4. Arquivo é enviado para Cloudflare R2
5. URL pública é gerada
6. Campo `fotoPerfil` do usuário é atualizado no MongoDB
7. Foto antiga é removida do R2 (cleanup)

### MongoDB Atlas

Banco de dados na nuvem hospedado no MongoDB Atlas.

**Configuração**:

```env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/database
```

**Características**:

- Cluster compartilhado (Free Tier)
- Conexão criptografada via TLS/SSL
- Índices otimizados para queries frequentes
- Modelos com validações nativas do Mongoose

---

## 📚 Documentação Adicional

### READMEs Específicos

- **`frontend/README.md`**: Documentação completa do aplicativo mobile
- **`backend/README.md`**: Documentação completa da API

---

## 🔐 Segurança

### Práticas Implementadas

- ✅ Senhas hasheadas com bcrypt
- ✅ Autenticação JWT com expiração
- ✅ Autorização por papel (aluno, professor, admin), com um teste que chama cada rota com cada papel
- ✅ Validação de entrada de dados
- ✅ CORS configurado
- ✅ Variáveis de ambiente para segredos

### Recomendações para Produção

- [ ] Usar HTTPS obrigatório
- [ ] Contador de tentativas de login compartilhado entre instâncias (hoje fica na memória)
- [ ] Adicionar refresh tokens
- [ ] Configurar helmet.js para headers de segurança
- [ ] Implementar logging de auditoria
- [ ] Usar secrets manager para credenciais

---

## 🚧 Próximas Funcionalidades

### Planejadas

- [ ] **Notificações Push**: Alertas para novas notas, atividades próximas e avisos importantes
- [ ] **Sincronização Offline**: Cache local com AsyncStorage para uso sem internet
- [ ] **Histórico de Mensagens do Chat**: Persistência de conversas com IA
- [ ] **Sistema de Mensagens**: Comunicação direta entre alunos e professores
- [ ] **Download de Documentos**: Baixar histórico escolar, certificados e materiais de aula
- [ ] **Autenticação Biométrica**: Face ID / Touch ID para login mais rápido
- [ ] **Integração com SIGA Oficial**: Sincronização automática com sistema SIGA da FATEC
- [ ] **Modo Dark**: Tema escuro nativo para economia de bateria
- [ ] **Compartilhamento**: Compartilhar horários e eventos do calendário
- [ ] **Geração de APK/IPA**: Build para distribuição nas lojas (Google Play / App Store)

---

## 👥 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/NovaFuncionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abra um Pull Request

---

## 📄 Licença

Este projeto é desenvolvido para fins acadêmicos da FATEC.

---

## 📞 Suporte

Para dúvidas ou problemas:

- Abra uma issue no repositório
- Verifique os READMEs específicos de cada módulo

---

## 📊 Status do Projeto

**Versão**: 1.0.0  
**Status**: Concluído. O backend está fora do ar, e a demo web roda com dados de exemplo.

**Frontend**: Build Android disponível via EAS

### Estatísticas

- **Total de Telas**: 9 (Login, Dashboard, Disciplinas, Detalhes, Notas, Frequência, Perfil, Calendário, Chat IA)
- **Total de Componentes Reutilizáveis**: 40+
- **Integração com Serviços Externos**: 3 (Gemini AI, Cloudflare R2, MongoDB Atlas)
- **Endpoints da API**: 20+
- **Cobertura de Testes**: Backend com testes de integração

