import { View, TouchableOpacity, Image } from 'react-native';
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
    <View className="flex-row items-center gap-4">
      <TouchableOpacity>
        <View className="relative">
          <Bell size={24} color={iconColor} />
          <View className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600 dark:border-zinc-950" />
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/perfil')}>
        {student?.profilePhoto ? (
          <Image
            source={{ uri: student.profilePhoto }}
            className="h-11 w-11 rounded-full border-[2.3px] border-red-500 shadow-[1px_1px_5px_4px_rgba(0,0,0,0)]"
          />
        ) : (
          <View className="h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800">
            <User size={20} color={iconColor} />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}
