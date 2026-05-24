# Documentação — AppFatec

Doc verificável para quem vai mexer no código. Cada arquivo tem rodapé `Verificado contra: <sha>` — releia o código se o SHA estiver muito desatualizado.

Setup e env vars ficam em [`../README.md`](../README.md). Esta pasta cobre **decisões, invariantes e pegadinhas** que o código não revela por si só.

## Por objetivo

| Quero... | Comece em |
|---|---|
| Entender o monorepo e os pontos de integração | [architecture/overview.md](architecture/overview.md) |
| Entender o fluxo login → token → fetch | [architecture/data-flow.md](architecture/data-flow.md) |
| Mexer em qualquer endpoint HTTP | [api/](api/) |
| Mexer em qualquer schema Mongo | [database/](database/) |
| Entender estratégia de migrations e transações | [database/migration-strategy.md](database/migration-strategy.md) |
| Nomear campos/enums/collections novos no banco | [database/naming-conventions.md](database/naming-conventions.md) |
| Mexer na tela de login | [modules/auth-frontend.md](modules/auth-frontend.md) |
| Mexer no chat com IA | [modules/chat-ai.md](modules/chat-ai.md) |
| Mexer no upload de foto | [modules/avatar-upload.md](modules/avatar-upload.md) |
| Mudar cor/tema/tokens | [conventions/styling.md](conventions/styling.md) |
| Saber qual primitivo UI usar | [conventions/ui-primitives.md](conventions/ui-primitives.md) |
| Rodar/configurar testes | [ops/testing.md](ops/testing.md) |
| Deploy backend ou build do app | [ops/deployment.md](ops/deployment.md) |
| Saber o que falta implementar | [roadmap/pending-features.md](roadmap/pending-features.md) |

## Por categoria

### Architecture
- [overview.md](architecture/overview.md) — topologia do monorepo e pontos de integração
- [data-flow.md](architecture/data-flow.md) — pipeline auth + hooks + axios

### API
- [auth.md](api/auth.md) — `/api/auth/login`
- [activities.md](api/activities.md) — CRUD `/api/activities`
- [courses-subjects-admin.md](api/courses-subjects-admin.md) — endpoints de admin/curso/disciplina
- [student.md](api/student.md) — `/api/student` + CRUD admin
- [upload-and-profile.md](api/upload-and-profile.md) — `/api/upload/avatar` + `/api/profile/photo` legado

### Database
- [activity.md](database/activity.md) — schema `Activity` + índices
- [course-subject.md](database/course-subject.md) — schemas `Course` e `Subject`
- [user.md](database/user.md) — schema `User` (com `materias` embedded)
- [migration-strategy.md](database/migration-strategy.md) — quando rodam, rollback, validação, backup, transações em dev local
- [naming-conventions.md](database/naming-conventions.md) — pt-BR vs en, PascalCase, timestamps (PRD 05)

### Modules
- [auth-frontend.md](modules/auth-frontend.md) — tela de login + AsyncStorage + axios
- [avatar-upload.md](modules/avatar-upload.md) — ImagePicker + multipart para R2
- [chat-ai.md](modules/chat-ai.md) — streaming Gemini + system prompt + persistência

### Conventions
- [styling.md](conventions/styling.md) — NativeWind, tokens, light lock, fontes de cor
- [ui-primitives.md](conventions/ui-primitives.md) — `components/ui/`, Pressable, FlashList vs FlatList

### Ops
- [deployment.md](ops/deployment.md) — App Engine + EAS Build
- [testing.md](ops/testing.md) — Jest backend + frontend, ausência de CI

### Roadmap
- [pending-features.md](roadmap/pending-features.md) — bloqueios cruzados e dívidas técnicas
