import { Tabs, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { Home, FileText, Calendar, BookOpen, CheckSquare, Sparkles, Fingerprint } from 'lucide-react-native';
import { View, Platform, useWindowDimensions, ActivityIndicator, Alert, Image } from 'react-native';
import { Sidebar } from '@/components/Sidebar';
import { TopBar } from '@/components/ui/TopBar';
import { TopBarProvider } from '@/lib/topBarContext';
import { useEffect, useRef, useState } from 'react';
import { isAuthenticated, getJustLoggedIn, setJustLoggedIn, setBypassAutoLogin } from '@/lib/auth';
import { isBiometricAvailable, isEnabled, authenticate } from '@/lib/biometric';
import { registerForPushNotifications, registerTokenWithBackend, setupNotificationListeners } from '@/lib/notifications';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { colors } from '@/lib/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AppLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const insets = useSafeAreaInsets();
  const activeScheme = isDark ? 'dark' : 'light';
  const cleanupRef = useRef<(() => void) | null>(null);

  const [isLocked, setIsLocked] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  const logoSource = isDark
    ? require('@/assets/logo_fatec_br.png')
    : require('@/assets/logo_fatec_cor.png');

  const runBiometricAuth = async () => {
    if (authenticating) return;
    setAuthenticating(true);
    try {
      const result = await authenticate('Acesse sua conta acadêmica');
      if (result.success) {
        setIsLocked(false);
        setFailedAttempts(0);
      } else {
        // If the user cancelled or requested password fallback, do not count as a failed biometric attempt.
        if (result.error !== 'user_cancel' && result.error !== 'user_fallback') {
          setFailedAttempts((prev) => {
            const next = prev + 1;
            if (next >= 3) {
              Alert.alert(
                'Acesso Bloqueado',
                'A autenticação biométrica falhou 3 vezes. Por favor, entre com seu CPF e senha.',
                [
                  {
                    text: 'Ok',
                    onPress: async () => {
                      setBypassAutoLogin(true);
                      router.replace('/');
                    },
                  },
                ]
              );
            }
            return next;
          });
        }
      }
    } catch (err) {
      console.error('Biometric auth error:', err);
    } finally {
      setAuthenticating(false);
    }
  };

  const handleUsePassword = async () => {
    setBypassAutoLogin(true);
    router.replace('/');
  };

  // N6: Single serialized effect for auth → push → listeners
  useEffect(() => {
    const init = async () => {
      // Check auth
      const authenticated = await isAuthenticated();
      if (!authenticated) {
        router.replace('/');
        return;
      }

      // Check biometrics availability and user settings
      const bioAvailableResult = await isBiometricAvailable();
      setBioAvailable(bioAvailableResult);
      const bioEnabled = await isEnabled();
      const skipBio = getJustLoggedIn();

      // If biometric settings are enabled, lock the screen first.
      if (bioEnabled && !skipBio) {
        setIsLocked(true);
        // Only trigger prompt if biometrics is available on the hardware/OS.
        if (bioAvailableResult) {
          setTimeout(() => {
            runBiometricAuth();
          }, 100);
        }
      } else {
        // Clear recent login flag for future checks
        if (skipBio) {
          setJustLoggedIn(false);
        }
      }

      // Register push notifications
      const token = await registerForPushNotifications();
      if (token) {
        await registerTokenWithBackend(token);
      }

      // B6: Setup notification listeners unconditionally using router.push
      // (Expo Router resolves by path — no need for navigationRef.isReady())
      cleanupRef.current = setupNotificationListeners((screen, params) => {
        router.push({ pathname: `/(app)/${screen}` as any, params });
      });
    };

    init();

    return () => {
      cleanupRef.current?.();
    };
  }, []);

  if (isLocked) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <View className="items-center gap-2 mb-12">
          <Image
            source={logoSource}
            style={{ width: 140, height: 42 }}
            resizeMode="contain"
          />
          <Text className="text-lg text-muted-foreground">Sistema Acadêmico</Text>
        </View>

        <View className="items-center gap-4 mb-12">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-primary/10">
             <Fingerprint size={48} color={bioAvailable ? colors[activeScheme].primary : colors[activeScheme].mutedForeground} style={!bioAvailable ? { opacity: 0.5 } : undefined} />
          </View>
          <Text className="text-xl font-bold text-foreground text-center">
            {bioAvailable ? 'Aplicativo Bloqueado' : 'Acesso Restrito'}
          </Text>
          <Text className="text-sm text-muted-foreground text-center px-6">
            {bioAvailable
              ? 'Use a biometria para desbloquear o acesso.'
              : 'A autenticação biométrica está ativada nas configurações, mas não está disponível ou configurada no seu dispositivo. Por favor, acesse com sua senha.'}
          </Text>
        </View>

        <View className="w-full max-w-xs gap-4">
          {bioAvailable && (
            <Button onPress={runBiometricAuth} className="h-12 w-full flex-row items-center justify-center gap-2" disabled={authenticating}>
              {authenticating ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Fingerprint size={20} color="white" />
                  <Text className="text-lg font-medium text-white">Desbloquear</Text>
                </>
              )}
            </Button>
          )}

          <Button variant={bioAvailable ? 'outline' : 'default'} onPress={handleUsePassword} className="h-12 w-full mt-2" disabled={authenticating}>
            <Text className={bioAvailable ? 'text-lg font-medium' : 'text-lg font-medium text-white'}>Entrar com CPF e Senha</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <TopBarProvider>
      <StatusBar style="auto" />
      <View className="flex-1 flex-row bg-background">
        {isDesktop && <Sidebar />}
        <View className="flex-1">
          <TopBar />
          <Tabs
            screenOptions={{
              headerShown: false,
            tabBarActiveTintColor: colors[activeScheme].primary,
            tabBarInactiveTintColor: colors[activeScheme].mutedForeground,
            tabBarStyle: isDesktop ? { display: 'none' } : {
              backgroundColor: isDark ? colors.dark.background : colors.light.background,
              borderTopColor: isDark ? colors.dark.border : colors.light.border,
              paddingTop: 8,
              paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
              height: 60 + (insets.bottom > 0 ? insets.bottom : 10),
            },

        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="notas"
        options={{
          title: 'Notas',
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'IA Fatec',
          tabBarIcon: ({ color }) => (
            <View
              style={{
                top: -20,
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: colors[activeScheme].primary,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: colors[activeScheme].primary,
                shadowOffset: {
                  width: 0,
                  height: 4,
                },
                shadowOpacity: 0.3,
                shadowRadius: 4.65,
                elevation: 8,
              }}>
              <Sparkles color="white" size={28} />
            </View>
          ),
          tabBarLabelStyle: {
            display: 'none',
          },
        }}
      />
      <Tabs.Screen
        name="presenca"
        options={{
          title: 'Presença',
          tabBarIcon: ({ color, size }) => <CheckSquare color={color} size={size} />,
        }}
      />

      <Tabs.Screen
        name="disciplinas"
        options={{
          title: 'Disciplinas',
          tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} />,
        }}
      />

      {/* Hidden Tabs */}
      <Tabs.Screen
        name="noticia/[id]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="calendario"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="disciplina/[id]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="notificacoes"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="plano/[id]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="mensagens/[userId]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="mensagens"
        options={{
          href: null,
        }}
      />
    </Tabs>
        </View>
      </View>
    </TopBarProvider>
  );
}
