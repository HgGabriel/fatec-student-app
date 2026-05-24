import '@/global.css';
import React from 'react';

import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, persistor } from '@/lib/queryClient';
import { useThemePreference } from '@/hooks/useThemePreference';
import * as SplashScreen from 'expo-splash-screen';

export { ErrorBoundary } from 'expo-router';

// Prevent the splash screen from auto-hiding before theme assets are loaded.
SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore error in environments where it might not be supported */
});

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const { loading } = useThemePreference(); // Loads preference and applies theme dynamically

  React.useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync().catch(() => {
        /* ignore error */
      });
    }
  }, [loading]);

  if (loading) {
    return null;
  }

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: persistor }}>
      <SafeAreaProvider>
        <ThemeProvider value={NAV_THEME[colorScheme === 'dark' ? 'dark' : 'light']}>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(app)" options={{ headerShown: false }} />
          </Stack>
          <PortalHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </PersistQueryClientProvider>
  );
}
