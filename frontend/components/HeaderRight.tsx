import { View, Pressable, Text } from 'react-native';
import { Image } from 'expo-image';
import { Bell, User, MessageCircle } from 'lucide-react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { LinearGradient } from 'expo-linear-gradient';

import { useStudent } from '@/hooks/useStudent';
import { colors } from '@/lib/colors';

export function HeaderRight() {
  const { student } = useStudent();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = colors[colorScheme ?? 'light'].foreground;

  const firstLetter = student?.name ? student.name.trim().charAt(0).toUpperCase() : '';

  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        onPress={() => router.push('/mensagens')}
        accessibilityRole="button"
        accessibilityLabel="Mensagens"
        className="h-10 w-10 items-center justify-center rounded-full bg-muted/40 active:opacity-90"
      >
        {({ pressed }) => (
          <View
            style={{ transform: [{ scale: pressed ? 0.92 : 1 }] }}
            className="h-10 w-10 items-center justify-center rounded-full"
          >
            <MessageCircle size={22} color={iconColor} />
          </View>
        )}
      </Pressable>

      <Pressable
        onPress={() => router.push('/notificacoes')}
        accessibilityRole="button"
        accessibilityLabel="Notificações"
        className="h-10 w-10 items-center justify-center rounded-full bg-muted/40 active:opacity-90"
      >
        {({ pressed }) => (
          <View
            style={{ transform: [{ scale: pressed ? 0.92 : 1 }] }}
            className="relative h-10 w-10 items-center justify-center rounded-full"
          >
            <Bell size={22} color={iconColor} />
            <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
          </View>
        )}
      </Pressable>

      <Pressable
        onPress={() => router.push('/perfil')}
        accessibilityRole="button"
        accessibilityLabel="Perfil"
        className="h-10 w-10 items-center justify-center rounded-full active:opacity-90"
      >
        {({ pressed }) => (
          <View style={{ transform: [{ scale: pressed ? 0.92 : 1 }] }}>
            {student?.profilePhoto ? (
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  overflow: 'hidden',
                  borderWidth: 2,
                  borderColor: colors[colorScheme ?? 'light'].primary,
                }}
              >
                <Image
                  source={{ uri: student.profilePhoto }}
                  style={{ width: 40, height: 40 }}
                  contentFit="cover"
                />
              </View>
            ) : firstLetter ? (
              <LinearGradient
                colors={isDark ? ['#dc2626', '#7f1d1d'] : ['#f87171', '#B20000']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text className="text-base font-bold text-white tracking-wider">
                  {firstLetter}
                </Text>
              </LinearGradient>
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-full border border-border bg-muted">
                <User size={20} color={iconColor} />
              </View>
            )}
          </View>
        )}
      </Pressable>
    </View>
  );
}
