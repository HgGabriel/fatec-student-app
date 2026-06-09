/**
 * haptics
 *
 * Wrapper fino sobre expo-haptics. Só dispara no nativo e quando o usuário
 * habilitou "Vibração ao tocar" nas configurações de acessibilidade. O estado é
 * mantido num store de módulo, atualizado pelo AccessibilityProvider, evitando
 * prop drilling até cada ponto de toque.
 */
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let enabled = true;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

export function triggerHaptic() {
  if (Platform.OS === 'web' || !enabled) return;
  Haptics.selectionAsync().catch(() => {
    /* haptics indisponível neste dispositivo — silencioso */
  });
}
