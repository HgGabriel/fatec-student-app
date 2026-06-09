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
import { rem } from 'nativewind';

// Base fixa: 14px (default nativo do css-interop com inlineRem: false).
// No web, rem.set() também atualiza document.documentElement.style.fontSize,
// então o valor absoluto aqui só importa para o nativo.
const BASE_REM = 14;

export function setCurrentFontScale(scale: number) {
  try {
    rem.set(BASE_REM * scale);
  } catch {
    /* ambiente sem suporte a rem — silencioso */
  }
}
