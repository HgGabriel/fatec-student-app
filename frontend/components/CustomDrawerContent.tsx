import {
  DrawerContentScrollView,
  DrawerItemList,
  DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { LogOut, User, Moon, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useStudent } from '@/hooks/useStudent';
import { removeToken } from '@/lib/auth';
import { getSavedPushTokenId, deleteTokenFromBackend } from '@/lib/notifications';

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { student, loading } = useStudent();

  const handleLogout = async () => {
    // B11: Delete push token from backend before clearing session
    const pushTokenId = await getSavedPushTokenId();
    if (pushTokenId) {
      await deleteTokenFromBackend(pushTokenId);
    }
    await removeToken();
    router.replace('/');
  };

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props}>
        <Pressable
          onPress={() => router.push('/perfil')}
          className="mb-2 min-h-[44px] border-b border-border p-4">
          {loading ? (
            <View className="flex-row items-center gap-4">
              <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-primary bg-muted">
                <User color="#B20000" size={32} />
              </View>
              <View>
                <Text className="text-lg font-bold text-foreground">Carregando...</Text>
              </View>
            </View>
          ) : student ? (
            <View className="flex-row items-center gap-4">
              {student.profilePhoto ? (
                <Image
                  source={{ uri: student.profilePhoto }}
                  className="h-16 w-16 rounded-full border-2 border-primary"
                />
              ) : (
                <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-primary bg-muted">
                  <User color="#B20000" size={32} />
                </View>
              )}
              <View>
                <Text className="text-lg font-bold text-foreground">{student.name}</Text>
                <Text className="text-sm text-muted-foreground">RA: {student.ra}</Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center gap-4">
              <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-primary bg-muted">
                <User color="#B20000" size={32} />
              </View>
              <View>
                <Text className="text-lg font-bold text-foreground">Usuário</Text>
              </View>
            </View>
          )}
        </Pressable>

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View className="space-y-2 border-t border-border p-4">
        {/* Theme toggle temporarily removed
        <Pressable
          onPress={toggleColorScheme}
          className="flex-row items-center gap-3 p-2 hover:bg-accent">
          {isDark ? <Sun color="#f59e0b" size={20} /> : <Moon color="#6366f1" size={20} />}
          <Text className="font-medium text-foreground">
            {isDark ? 'Modo Claro' : 'Modo Escuro'}
          </Text>
        </Pressable>
        */}

        <Pressable
          onPress={handleLogout}
          className="flex-row items-center gap-3 rounded-md p-3 min-h-[44px] hover:bg-destructive/10">
          <LogOut color="#B20000" size={20} />
          <Text className="text-base font-medium text-destructive">Sair</Text>
        </Pressable>
      </View>
    </View>
  );
}
