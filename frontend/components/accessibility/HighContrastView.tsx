/**
 * HighContrastView
 *
 * Envolve a árvore do app e, quando o alto contraste está ativo, sobrescreve os
 * tokens de cor semânticos via `vars()` do NativeWind. Como `vars()` funciona em
 * web e nativo, os tokens reforçados (texto/borda mais escuros, WCAG AAA)
 * cascateiam para todos os componentes que usam `text-foreground`,
 * `text-muted-foreground`, `border-border`, etc.
 */
import { View } from 'react-native';
import { vars } from 'nativewind';
import type { ReactNode } from 'react';
import { useAccessibility } from '@/lib/accessibilityContext';

const HIGH_CONTRAST_VARS = vars({
  '--foreground': '0 0% 0%',
  '--muted-foreground': '0 0% 30%',
  '--border': '0 0% 40%',
});

export function HighContrastView({ children }: { children: ReactNode }) {
  const { highContrast } = useAccessibility();
  return (
    <View style={[{ flex: 1 }, highContrast ? HIGH_CONTRAST_VARS : null]}>{children}</View>
  );
}
