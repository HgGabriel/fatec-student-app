/**
 * textScaling
 *
 * Escala de fonte global, controlada dentro do app (independente da configuração
 * do SO). Faz um patch único no `render` dos componentes `Text` e `TextInput` do
 * react-native para multiplicar o `fontSize` já resolvido pelo NativeWind por um
 * fator vindo de um store de módulo.
 *
 * Funciona em nativo e no react-native-web porque ambos achatam `style` antes de
 * renderizar. Importado por efeito colateral no topo de `app/_layout.tsx`, antes
 * de qualquer componente montar. O fator é atualizado pelo AccessibilityProvider
 * via `setCurrentFontScale`.
 *
 * Só escalamos quando o estilo já possui um `fontSize` explícito — assim não
 * quebramos textos aninhados que herdam o tamanho do pai.
 */
import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';

let currentScale = 1;
let allowSystemScaling = true;

export function setCurrentFontScale(scale: number, followSystem: boolean) {
  currentScale = scale;
  allowSystemScaling = followSystem;
}

type Renderable = { render?: (props: any, ref: any) => any };

function patch(Component: Renderable) {
  const original = Component.render;
  if (typeof original !== 'function' || (original as any).__a11yPatched) return;

  const patched = function (this: unknown, props: any, ref: any) {
    const flat = StyleSheet.flatten(props?.style) as { fontSize?: number } | undefined;
    const hasFontSize = typeof flat?.fontSize === 'number';

    const nextProps = {
      ...props,
      allowFontScaling: allowSystemScaling,
      style: hasFontSize
        ? [props.style, { fontSize: (flat!.fontSize as number) * currentScale }]
        : props.style,
    };
    return original.call(this, nextProps, ref);
  };
  (patched as any).__a11yPatched = true;
  Component.render = patched;
}

patch(RNText as unknown as Renderable);
patch(RNTextInput as unknown as Renderable);
