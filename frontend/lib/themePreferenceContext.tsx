/**
 * ThemePreferenceContext
 *
 * Singleton context for the user's preferred color-scheme ('light' | 'dark' | 'system').
 * Wrap the root layout with <ThemePreferenceProvider> once.  All consumers (perfil,
 * _layout, etc.) share the same state, so setColorScheme is always called exactly once
 * per preference change — no conflicting calls between multiple hook instances.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';
import { useColorScheme as useNWColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_PREF_KEY = '@color_scheme_pref';

type ThemePref = 'light' | 'dark' | 'system';

interface ThemePreferenceContextValue {
  themePreference: ThemePref;
  setThemePreference: (pref: ThemePref) => Promise<void>;
  loading: boolean;
}

const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(null);

export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const { setColorScheme } = useNWColorScheme();
  const systemScheme = useRNColorScheme();
  const [themePreference, setThemePrefState] = useState<ThemePref>('system');
  const [loading, setLoading] = useState(true);

  // 1. Load persisted preference once on mount
  useEffect(() => {
    const load = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_PREF_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setThemePrefState(saved);
        }
      } catch (err) {
        console.error('[ThemePreference] Failed to load preference', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // 2. Apply color scheme whenever preference or system scheme changes
  useEffect(() => {
    console.log('[ThemePreferenceContext] Applying color scheme:', themePreference, 'system:', systemScheme);
    if (themePreference === 'system') {
      setColorScheme(systemScheme === 'dark' ? 'dark' : 'light');
    } else {
      setColorScheme(themePreference);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themePreference, systemScheme]);

  const setThemePreference = useCallback(async (pref: ThemePref) => {
    console.log('[ThemePreferenceContext] Changing theme to:', pref);
    try {
      await AsyncStorage.setItem(THEME_PREF_KEY, pref);
      setThemePrefState(pref);
      console.log('[ThemePreferenceContext] Theme state set to:', pref);
    } catch (err) {
      console.error('[ThemePreference] Failed to save preference', err);
    }
  }, []);

  return (
    <ThemePreferenceContext.Provider value={{ themePreference, setThemePreference, loading }}>
      {children}
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const ctx = useContext(ThemePreferenceContext);
  if (!ctx) {
    throw new Error('useThemePreference must be used inside <ThemePreferenceProvider>');
  }
  return ctx;
}
