# Convenção — UI Primitives e Listas

**Escopo:** Frontend
**Arquivos primários:** [`components/ui/`](../../frontend/components/ui/), [`components/ui/button.tsx`](../../frontend/components/ui/button.tsx), [`components/ui/PageHeader.tsx`](../../frontend/components/ui/PageHeader.tsx)

## Resumo

`components/ui/` segue o padrão `@rn-primitives` (família shadcn para React Native): cada primitivo é um wrapper tipado em torno de um `Pressable`/`View`/`Text` com variantes via `class-variance-authority` (cva). 33 primitivos disponíveis. **Reusar antes de criar.**

## Regras

### 1. `Pressable` é o touchable padrão

✅ `import { Pressable } from 'react-native'`
❌ `import { TouchableOpacity } from 'react-native'`

**Por quê:** consistência com os primitivos UI (todos usam `Pressable`) e melhor compatibilidade web. Exceções existentes: `app/(app)/dashboard.tsx` e `app/(app)/disciplina/[id].tsx` ainda usam `TouchableOpacity` em pontos específicos — não copiar.

### 2. `FlashList` para listas longas, `FlatList` para curtas

✅ Use `@shopify/flash-list` em listas com 50+ itens potenciais (presença, notas, disciplinas, atividades). Já em uso em [`app/(app)/presenca.tsx`](../../frontend/app/(app)/presenca.tsx), [`notas.tsx`](../../frontend/app/(app)/notas.tsx), [`disciplinas.tsx`](../../frontend/app/(app)/disciplinas.tsx).
✅ `FlatList` é aceitável em listas curtas com features específicas — ex.: [`chat.tsx`](../../frontend/app/(app)/chat.tsx) usa `FlatList inverted` porque `FlashList` tem caveats com `inverted`.

**Não converta cegamente.** A regra é tamanho × custo, não dogma.

### 3. Use primitivos UI existentes

Existem em [`components/ui/`](../../frontend/components/ui/): `accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `avatar`, `badge`, `button`, `card`, `checkbox`, `collapsible`, `context-menu`, `dialog`, `dropdown-menu`, `hover-card`, `icon`, `input`, `label`, `menubar`, `popover`, `progress`, `radio-group`, `select`, `separator`, `skeleton`, `switch`, `tabs`, `text`, `textarea`, `toggle`, `toggle-group`, `tooltip`, `PageHeader`, `native-only-animated-view`.

Antes de criar `MyButton`, `MyCard`: cheque se existe. Para variante visual, **passe `variant`/`className`** ao primitivo existente, não duplique.

### 4. `Button` tem 6 variants × 4 sizes

Definidos em [`button.tsx:14-48`](../../frontend/components/ui/button.tsx#L14-L48):
- variant: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
- size: `default`, `sm`, `lg`, `icon`

Todos têm `min-h-[44px]` em mobile (touch target Apple/Material). Override só se houver razão de design documentada.

### 5. `PageHeader` é o header padrão de telas autenticadas

Todas as telas em `(app)/` (exceto chat, que customiza) usam [`PageHeader`](../../frontend/components/ui/PageHeader.tsx). Aceita `title`, `subtitle`, `showUserControls`. **Não reinvente** — para variação, estender componente, não duplicar layout.

### 6. Texto via `<Text>` do primitivo, não direto

`components/ui/text.tsx` registra `TextClassContext` que controla cor por contexto (ex.: dentro de `<Button>`, o texto herda `text-primary-foreground` automaticamente, ver [`button.tsx:97-103`](../../frontend/components/ui/button.tsx#L97-L103)). Usar `Text` do `react-native` direto perde essa cascata.

### 7. Variantes com `cva` (`class-variance-authority`)

Padrão para novo primitivo com múltiplas formas visuais. Ver [`button.tsx`](../../frontend/components/ui/button.tsx) como referência canônica. `cn()` (`lib/utils.ts`) concatena classes com dedupe.

## Pegadinhas conhecidas

- **`Button` injeta `disabled && 'opacity-50'` por padrão** ([`button.tsx:99`](../../frontend/components/ui/button.tsx#L99)). Não duplicar.
- **Strings raras `-md` no início das classes** (ex.: [`button.tsx:8,44,45`](../../frontend/components/ui/button.tsx#L8)) — provavelmente `rounded-md` truncado ao copiar. Como `--radius: 0.01rem` (ver [styling.md](./styling.md)), o efeito é invisível mas a string é lixo. Não reproduzir em primitivos novos.
- **`Platform.select({ web: ... })` para features browser-only.** Hover, focus-visible, ring — só funcionam em web. Pattern em uso em `button.tsx`; replicar para outros primitivos.
- **Componentes em raíz de `components/` (sem `ui/`)** são domain-specific: `Sidebar.tsx`, `HeaderRight.tsx`, `CustomDrawerContent.tsx`, e as subpastas `dashboard/`, `attendance/`, `disciplina/`, `grades/`, `profile/`. Não confundir com primitivos.

## Não coberto

- Lista exaustiva de props por primitivo → ler cada arquivo direto.
- Padrões de animação (`reanimated`, `moti`) → não documentado nesta rodada.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** frontend/components/ui/button.tsx, frontend/components/ui/PageHeader.tsx, frontend/components/ui/ (índice)
