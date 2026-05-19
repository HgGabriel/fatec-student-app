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

> ⚠️ **Divergência conhecida:** `global.css` e `colors.ts` usam `#d71921` (vermelho FATEC oficial). `lib/theme.ts` usa `hsl(2 69% 52%)` (≈ `#d93732`, "SP red"). Resultado: header/back arrow do React Navigation aparece em um vermelho ligeiramente diferente do que o resto do app. Consolidar é dívida ([`theme.ts:4`](../../frontend/lib/theme.ts#L4)).

### 4. Light mode é trancado em runtime

[`app/_layout.tsx:17-19`](../../frontend/app/_layout.tsx#L17-L19) força `setColorScheme('light')` no mount. A infraestrutura dark existe (`darkMode: 'class'` em [`tailwind.config.js:5`](../../frontend/tailwind.config.js#L5); `.dark:root` em [`global.css:47`](../../frontend/global.css#L47); `THEME.dark` em [`theme.ts:47-87`](../../frontend/lib/theme.ts#L47-L87)), mas não há toggle. **Não remover esse `setColorScheme` sem ativar o resto.**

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
- **`darkMode: 'class'`** + light forçado significa que se algum componente render-condiciona via `useColorScheme()` (ex.: [`app/(app)/_layout.tsx:9`](../../frontend/app/(app)/_layout.tsx#L9)), o branch escuro é dead code. Não escreva lógica nova baseada nisso.

## Não coberto

- Componentes prontos que já consomem tokens → [conventions/ui-primitives.md](./ui-primitives.md).
- Como ativar dark mode → roadmap, não implementado.

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** frontend/tailwind.config.js, frontend/global.css, frontend/lib/theme.ts, frontend/lib/colors.ts, frontend/app/_layout.tsx
