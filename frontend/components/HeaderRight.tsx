import { View, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Bell, User } from 'lucide-react-native';
import { router } from 'expo-router';
import { useStudent } from '@/hooks/useStudent';
import { useColorScheme } from 'nativewind';

export function HeaderRight() {
  const { student } = useStudent();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = isDark ? '#f4f4f5' : '#18181b'; // zinc-100 : zinc-900

  return (
    <View className="flex-row items-center gap-2">
      <Pressable className="relative min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70">
        <Bell size={24} color={iconColor} />
        <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600 dark:border-zinc-950" />
      </Pressable>

      <Pressable onPress={() => router.push('/perfil')} className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70">
        {student?.profilePhoto ? (
          <Image
            source={{ uri: student.profilePhoto }}
            className="h-11 w-11 rounded-full border-[2.3px] border-red-500 shadow-[1px_1px_5px_4px_rgba(0,0,0,0)]"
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
