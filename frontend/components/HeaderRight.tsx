import { View, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Bell, User } from 'lucide-react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';

import { useStudent } from '@/hooks/useStudent';
import { colors } from '@/lib/colors';

export function HeaderRight() {
  const { student } = useStudent();
  const { colorScheme } = useColorScheme();
  const iconColor = colors[colorScheme ?? 'light'].foreground;

  return (
    <View className="flex-row items-center gap-1">
      <Pressable
        onPress={() => router.push('/notificacoes')}
        accessibilityRole="button"
        accessibilityLabel="Notificações"
        className="relative min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70"
      >
        <Bell size={24} color={iconColor} />
        <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
      </Pressable>

      <Pressable
        onPress={() => router.push('/perfil')}
        accessibilityRole="button"
        accessibilityLabel="Perfil"
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70"
      >
        {student?.profilePhoto ? (
          <Image
            source={{ uri: student.profilePhoto }}
            className="h-10 w-10 rounded-full border-[2px] border-primary"
          />
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-full border border-border bg-muted">
            <User size={20} color={iconColor} />
          </View>
        )}
      </Pressable>
    </View>
  );
}
