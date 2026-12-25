/**
 * textScaling
 *
 * Escala de fonte global controlada dentro do app, via o observable `rem` do
 * NativeWind (react-native-css-interop). As classes Tailwind de tamanho de fonte
 * (e espaçamento) são compiladas em unidades `rem` resolvidas em tempo de
 * execução; alterar o `rem` reescala todo o conteúdo e dispara re-render dos
 * componentes afetados.
 *
 * Funciona nas duas plataformas com a mesma API:
 *  - Nativo: `rem.set` atualiza o observable → estilos `rem` são reavaliados.
 *  - Web: `rem.set` também ajusta `document.documentElement.style.fontSize`,
 *    reescalando o CSS baseado em `rem`.
 *
 * O fator é aplicado pelo AccessibilityProvider via `setCurrentFontScale`.
 */
import { Platform } from 'react-native';
import { rem } from 'nativewind';

// Base fixa: 14px (default nativo do css-interop com inlineRem: false).
// No web, rem.set() também atualiza document.documentElement.style.fontSize,
// então o valor absoluto aqui só importa para o nativo.
const BASE_REM = 14;

let userScale = 1;
let listening = false;

/**
 * No web, telas grandes (2K, 4K) deixam o conteúdo pequeno demais. Este fator
 * cresce com a tela a partir de ~1700px de largura (cerca de 1,5x numa tela
 * 2560x1440) e nunca reduz abaixo do tamanho normal.
 */
function screenFactor(): number {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 1;
  const fit = Math.min(window.innerWidth * 0.0095, window.innerHeight * 0.022) / 16;
  return Math.min(Math.max(fit, 1), 1.6);
}

function apply() {
  try {
    rem.set(BASE_REM * userScale * screenFactor());
  } catch {
    /* ambiente sem suporte a rem — silencioso */
  }
}

/** Fator atual da interface (preferência de fonte × tamanho da tela). */
export function uiScale(): number {
  return userScale * screenFactor();
}

export function setCurrentFontScale(scale: number) {
  userScale = scale;
  apply();
  if (!listening && Platform.OS === 'web' && typeof window !== 'undefined') {
    listening = true;
    window.addEventListener('resize', apply);
  }
}
