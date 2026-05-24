import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';
import { useColorScheme as useNWColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_PREF_KEY = '@color_scheme_pref';

export function useThemePreference() {
  const { setColorScheme } = useNWColorScheme();
  const systemScheme = useRNColorScheme();
  const [themePreference, setThemePrefState] = useState<'light' | 'dark' | 'system'>('system');
  const [loading, setLoading] = useState(true);

  // 1. Initial load from AsyncStorage
  useEffect(() => {
    const loadPreference = async () => {
      try {
        const savedPref = await AsyncStorage.getItem(THEME_PREF_KEY);
        if (savedPref === 'light' || savedPref === 'dark' || savedPref === 'system') {
          setThemePrefState(savedPref);
        }
      } catch (error) {
        console.error('Failed to load theme preference', error);
      } finally {
        setLoading(false);
      }
    };
    loadPreference();
  }, []);

  // 2. React to system scheme changes or preference changes
  useEffect(() => {
    if (themePreference === 'system') {
      setColorScheme(systemScheme === 'dark' ? 'dark' : 'light');
    } else {
      setColorScheme(themePreference);
    }
  }, [themePreference, systemScheme]);

  const setThemePreference = async (pref: 'light' | 'dark' | 'system') => {
    try {
      await AsyncStorage.setItem(THEME_PREF_KEY, pref);
      setThemePrefState(pref);
    } catch (error) {
      console.error('Failed to save theme preference', error);
    }
  };

  return { themePreference, setThemePreference, loading };
}
