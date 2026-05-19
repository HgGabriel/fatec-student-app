# Roadmap — Features Pendentes

**Escopo:** Both
**Arquivos primários:** [`README.md`](../../README.md)

## Resumo

Esta doc consolida as features pendentes com prioridades implícitas observadas no código e linka para os dois principais bloqueios — **persistência de sessão** e **segurança de rotas administrativas** — já que ambos são pré-requisitos para vários itens.

## Lista

Resumo de 2026-05-18:
- Push notifications
- Offline sync / local caching
- Chat history persistence (⚠️ **parcialmente já implementado** — ver [modules/chat-ai.md](../modules/chat-ai.md), `@chat_messages` em AsyncStorage.)
- Student-teacher messaging
- Biometric authentication
- Dark mode activation
- Official SIGA integration

## Bloqueios cruzados

Algumas features dependem de remediação prévia. Linkar antes de planejar implementação:

| Feature | Bloqueio | Doc |
|---|---|---|
| Biometric auth, dark mode, qualquer feature pós-login | `isAuthenticated()`/`initializeAuth()` precisam ser efetivamente chamados — hoje a sessão não persiste | [architecture/data-flow.md](../architecture/data-flow.md) |
| Student-teacher messaging | Sem auth real nas rotas admin/student significa que CRUD de usuários é trivial; mensagens autenticadas exigem corrigir isso primeiro | — |
| Dark mode activation | Infraestrutura existe (CSS vars + `THEME.dark` + `darkMode: 'class'`), mas `setColorScheme('light')` força light em runtime. Remover sem refatorar componentes que assumem light quebra UI. | [conventions/styling.md](../conventions/styling.md) |
| Push notifications | Requer backend para registrar tokens — não há tabela/endpoint hoje | — |
| Official SIGA integration | API/contrato SIGA não está acessível neste repo | — |
| Offline sync | Hooks (`useStudent`/`useActivities`) não têm camada de cache — adicionar SWR/React Query antes | [architecture/data-flow.md](../architecture/data-flow.md) |

## Dívidas técnicas relacionadas (não-feature)

Itens que travam ou degradam features futuras, mas que não aparecem na lista de "Pending Features":

- Duplicidade `/api/upload` vs `/api/profile` — consolidar antes de adicionar outras features de mídia ([api/upload-and-profile.md](../api/upload-and-profile.md)).
- `LoginResponse` TS espera `{ user }` que backend não envia ([api/auth.md](../api/auth.md)) — corrigir antes de feature que dependa desse campo.
- Sem CI — qualquer remediação pode regredir sem detecção ([ops/testing.md](../ops/testing.md)).
- Drift de cores `#d71921` vs `#d93732` no React Navigation ([conventions/styling.md](../conventions/styling.md)).

## Não coberto

- Estimativas (tempo/esforço) — depende do time, não do código.
- Sequenciamento priorizado — decisão de produto.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** README.md
