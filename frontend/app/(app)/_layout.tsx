import { Tabs, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Home, FileText, Calendar, BookOpen, CheckSquare, Sparkles, MessageCircle } from 'lucide-react-native';
import { View, Platform, useWindowDimensions } from 'react-native';
import { Sidebar } from '@/components/Sidebar';
import { useEffect, useRef } from 'react';
import { isAuthenticated } from '@/lib/auth';
import { registerForPushNotifications, registerTokenWithBackend, setupNotificationListeners } from '@/lib/notifications';

export default function AppLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const cleanupRef = useRef<(() => void) | null>(null);

  // N6: Single serialized effect for auth → push → listeners
  useEffect(() => {
    const init = async () => {
      // Check auth
      const authenticated = await isAuthenticated();
      if (!authenticated) {
        router.replace('/');
        return;
      }

      // Register push notifications
      const token = await registerForPushNotifications();
      if (token) {
        await registerTokenWithBackend(token);
      }

      // B6: Setup notification listeners unconditionally using router.push
      // (Expo Router resolves by path — no need for navigationRef.isReady())
      cleanupRef.current = setupNotificationListeners((screen, params) => {
        router.push({ pathname: `/(app)/${screen}`, params });
      });
    };

    init();

    return () => {
      cleanupRef.current?.();
    };
  }, []);

  return (
    <View className="flex-1 flex-row bg-background">
      {isDesktop && <Sidebar />}
      <View className="flex-1">
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: '#d71921',
            tabBarInactiveTintColor: isDark ? '#a1a1aa' : '#737373',
            tabBarStyle: isDesktop ? { display: 'none' } : {
              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
              borderTopColor: isDark ? '#262626' : '#e5e5e5',
              paddingTop: 8,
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
                backgroundColor: '#d71921',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#d71921',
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
        name="mensagens"
        options={{
          title: 'Mensagens',
          tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} />,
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
    </Tabs>
      </View>
    </View>
  );
}
