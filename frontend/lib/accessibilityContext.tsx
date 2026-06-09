/**
 * AccessibilityContext
 *
 * Singleton com as preferências de acessibilidade do usuário (escala de fonte,
 * alto contraste, foco de teclado no web, VLibras, haptics, fonte do sistema).
 * Espelha o padrão do ThemePreferenceContext: carrega uma vez no mount, persiste
 * em AsyncStorage e expõe um setter async. Todo o estado vive num único JSON sob
 * a chave `@accessibility_prefs`.
 *
 * Os efeitos colaterais (escala global de texto, classe de foco no web, estado de
 * haptics) são aplicados aqui; alto contraste e VLibras são aplicados por
 * componentes dedicados (HighContrastView, VLibrasWidget) que leem este contexto.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setCurrentFontScale } from '@/lib/textScaling';
import { setHapticsEnabled } from '@/lib/haptics';

const A11Y_PREFS_KEY = '@accessibility_prefs';

export type FontScale = 'small' | 'default' | 'large' | 'xlarge';

export const FONT_SCALE_FACTORS: Record<FontScale, number> = {
  small: 0.9,
  default: 1,
  large: 1.15,
  xlarge: 1.3,
};

export interface A11yPrefs {
  fontScale: FontScale;
  highContrast: boolean;
  focusVisible: boolean; // web
  libras: boolean; // web
  haptics: boolean; // mobile
  followSystemFontScale: boolean; // mobile (allowFontScaling)
}

const DEFAULT_PREFS: A11yPrefs = {
  fontScale: 'default',
  highContrast: false,
  focusVisible: false,
  libras: false,
  haptics: true,
  followSystemFontScale: true,
};

interface A11yContextValue extends A11yPrefs {
  setPref: <K extends keyof A11yPrefs>(key: K, value: A11yPrefs[K]) => Promise<void>;
  loading: boolean;
}

const AccessibilityContext = createContext<A11yContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);

  // 1. Carrega preferências persistidas uma vez no mount
  useEffect(() => {
    const load = async () => {
      try {
        const saved = await AsyncStorage.getItem(A11Y_PREFS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<A11yPrefs>;
          setPrefs({ ...DEFAULT_PREFS, ...parsed });
        }
      } catch (err) {
        console.error('[Accessibility] Falha ao carregar preferências', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // 2. Aplica efeitos colaterais sempre que as preferências mudarem
  useEffect(() => {
    setCurrentFontScale(FONT_SCALE_FACTORS[prefs.fontScale], prefs.followSystemFontScale);
    setHapticsEnabled(prefs.haptics);

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.classList.toggle('a11y-focus-visible', prefs.focusVisible);
    }
  }, [prefs]);

  const setPref = useCallback(
    async <K extends keyof A11yPrefs>(key: K, value: A11yPrefs[K]) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: value };
        AsyncStorage.setItem(A11Y_PREFS_KEY, JSON.stringify(next)).catch((err) =>
          console.error('[Accessibility] Falha ao salvar preferências', err)
        );
        return next;
      });
    },
    []
  );

  return (
    <AccessibilityContext.Provider value={{ ...prefs, setPref, loading }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): A11yContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside <AccessibilityProvider>');
  }
  return ctx;
}
