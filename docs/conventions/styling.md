# Convenção — Estilo e Tema

**Escopo:** Frontend
**Arquivos primários:** [`tailwind.config.js`](../../frontend/tailwind.config.js), [`global.css`](../../frontend/global.css), [`lib/theme.ts`](../../frontend/lib/theme.ts), [`lib/colors.ts`](../../frontend/lib/colors.ts), [`app/_layout.tsx`](../../frontend/app/_layout.tsx)

## Resumo

NativeWind (Tailwind para RN) com tokens HSL declarados como CSS variables. Tokens semânticos (`bg-background`, `text-foreground`, `text-primary`) são preferidos sobre cores raw. Modo claro forçado em runtime — escuro existe nos CSS vars mas não pode ser ativado por UI.

## Regras

### 1. Use sempre tokens semânticos no `className`

✅ `className="bg-background text-foreground border-border"`
❌ `className="bg-white text-zinc-900 border-zinc-200"`

**Por quê:** as variáveis HSL em [`global.css`](../../frontend/global.css) são a única fonte de verdade. Hardcodar hex/classes Tailwind padrão (`bg-zinc-*`, `text-gray-*`) quebra a paleta institucional e impede um futuro dark mode.

### 2. Para contextos não-NativeWind (ex.: `tabBarActiveTintColor`), use `lib/colors.ts`

[`lib/colors.ts`](../../frontend/lib/colors.ts) expõe um subset em hex puro para APIs do React Navigation/RN que não aceitam `className`. **Não duplique cores na tela** — adicione lá se faltar.

### 3. Não recrie a paleta em arquivos novos

Já existem **3 fontes de cor**:
- [`global.css`](../../frontend/global.css) — vars HSL consumidas pelo NativeWind.
- [`lib/colors.ts`](../../frontend/lib/colors.ts) — hex p/ APIs RN.
- [`lib/theme.ts`](../../frontend/lib/theme.ts) — objeto `THEME` + `NAV_THEME` para `@react-navigation`.

> ⚠️ **Divergência de vermelho resolvida:** `lib/theme.ts` importa diretamente de `lib/colors.ts` (`colors.light.primary`) garantindo um único tom `#d71921` para botões, textos e React Navigation (header/back arrow).

### 4. Preferências de Tema e suporte a Dark Mode

O aplicativo suporta temas Claro (Light), Escuro (Dark) e Automático (System). A preferência é persistida no AsyncStorage sob a chave `@color_scheme_pref` e gerenciada pelo hook `useThemePreference` (chamado no bootstrap em `app/_layout.tsx`).
O toggle de tema está disponível nas configurações da tela de perfil (`perfil.tsx`).
Todos os componentes devem herdar e respeitar as cores semânticas declaradas em `global.css` para garantir compatibilidade com ambos os modos.

### 5. Tokens existentes (não inventar novos)

Disponíveis via NativeWind a partir de [`tailwind.config.js:10-44`](../../frontend/tailwind.config.js#L10-L44):
`background`, `foreground`, `border`, `input`, `ring`, `primary` (+ `-foreground`), `secondary` (+ `-foreground`), `destructive` (+ `-foreground`), `muted` (+ `-foreground`), `accent` (+ `-foreground`), `popover` (+ `-foreground`), `card` (+ `-foreground`).

Para adicionar token novo: declarar var em `global.css` (light + dark) **e** registrar em `tailwind.config.js`. Manter os dois lados.

### 6. `--radius` é 0.01rem

[`global.css:36`](../../frontend/global.css#L36) — `--radius: 0.01rem`. Bug ou intenção? Praticamente zero, então `rounded-md`/`rounded-lg` ficam quadrados. Componentes usam classes literais (`rounded-2xl`, `rounded-full`) quando querem cantos arredondados. Não confiar nos tokens de raio.

### 7. Família fonte `segoe` é caso-especial

`font-segoe` é a única familia custom registrada ([`tailwind.config.js:46`](../../frontend/tailwind.config.js#L46)). Usada apenas no botão Microsoft do login ([`app/index.tsx:177`](../../frontend/app/index.tsx#L177)). Resto do app usa font do sistema.

## Pegadinhas conhecidas

- **Tokens HSL exigem `hsl(var(--token))`** no `tailwind.config.js`. Mudar a sintaxe quebra todas as classes — não migrar para Tailwind v4 sem refatorar.
- **`tailwindcss-animate`** ([`tailwind.config.js:75`](../../frontend/tailwind.config.js#L75)) registra `accordion-down`/`accordion-up`. Outras animações em RN usam `react-native-reanimated` ou `moti` — não Tailwind.
- **`darkMode: 'class'`** agora é controlado pelo hook de preferência de tema que escreve no NativeWind.

## Não coberto

- Componentes prontos que já consomem tokens → [conventions/ui-primitives.md](./ui-primitives.md).

---
**Verificado contra:** `0c757b1` modificado em 2026-05-24
**Arquivos cobertos:** frontend/tailwind.config.js, frontend/global.css, frontend/lib/theme.ts, frontend/lib/colors.ts, frontend/app/_layout.tsx, frontend/hooks/useThemePreference.ts
