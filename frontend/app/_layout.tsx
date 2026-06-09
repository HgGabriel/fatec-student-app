import '@/global.css';
import '@/lib/nativewindInterop';
import '@/lib/textScaling';
import React, { useMemo } from 'react';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from 'expo-router/react-navigation';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, persistor } from '@/lib/queryClient';
import {
  ThemePreferenceProvider,
  useThemePreference,
} from '@/lib/themePreferenceContext';
import { AccessibilityProvider, useAccessibility } from '@/lib/accessibilityContext';
import { HighContrastView } from '@/components/accessibility/HighContrastView';
import VLibrasWidget from '@/components/accessibility/VLibrasWidget';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Raleway_400Regular,
  Raleway_700Bold,
} from '@expo-google-fonts/raleway';
import {
  NotoSans_400Regular,
  NotoSans_700Bold,
} from '@expo-google-fonts/noto-sans';

export { ErrorBoundary } from 'expo-router';

// Prevent the splash screen from auto-hiding before theme assets are loaded.
SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore error in environments where it might not be supported */
});

/**
 * Inner layout — rendered inside ThemePreferenceProvider so it can read the
 * shared loading state to hide the splash screen at the right moment.
 */
function RootLayoutInner() {
  const { colorScheme } = useColorScheme();
  const { loading } = useThemePreference();
  const { libras } = useAccessibility();

  const [fontsLoaded] = useFonts({
    Raleway_400Regular,
    Raleway_700Bold,
    NotoSans_400Regular,
    NotoSans_700Bold,
  });

  const navTheme = useMemo(
    () => NAV_THEME[colorScheme === 'dark' ? 'dark' : 'light'],
    [colorScheme]
  );

  React.useEffect(() => {
    if (!loading && fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {
        /* ignore error */
      });
    }
  }, [loading, fontsLoaded]);

  // Do NOT return null while loading — that would unmount the <Stack> and destroy the
  // navigation context, causing "Couldn't find a navigation context" errors in any
  // component that uses usePathname() or router hooks (e.g. TopBar).
  // SplashScreen.preventAutoHideAsync() keeps the splash visible until hideAsync() is
  // called above, so users never see a flash of unstyled content.

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: persistor }}>
      <SafeAreaProvider>
        <HighContrastView>
          <ThemeProvider value={navTheme}>
            <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(app)" options={{ headerShown: false }} />
            </Stack>
            <PortalHost />
            <VLibrasWidget enabled={libras} />
          </ThemeProvider>
        </HighContrastView>
      </SafeAreaProvider>
    </PersistQueryClientProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <AccessibilityProvider>
        <RootLayoutInner />
      </AccessibilityProvider>
    </ThemePreferenceProvider>
  );
}
