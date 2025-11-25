import {
  DrawerContentScrollView,
  DrawerItemList,
  DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { View, Text, Image, Pressable } from 'react-native';
import { router } from 'expo-router';
import { LogOut, User, Moon, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useStudent } from '@/hooks/useStudent';

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { student, loading } = useStudent();

  const handleLogout = () => {
    router.replace('/');
  };

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props}>
        <Pressable
          onPress={() => router.push('/perfil')}
          className="p-4 mb-2 border-b border-border"
        >
          {loading ? (
            <View className="flex-row items-center gap-4">
              <View className="w-16 h-16 border-2 rounded-full border-primary bg-muted items-center justify-center">
                <User color="#d71921" size={32} />
              </View>
              <View>
                <Text className="text-lg font-bold text-foreground">
                  Carregando...
                </Text>
              </View>
            </View>
          ) : student ? (
            <View className="flex-row items-center gap-4">
              {student.profilePhoto ? (
                <Image
                  source={{ uri: student.profilePhoto }}
                  className="w-16 h-16 border-2 rounded-full border-primary"
                />
              ) : (
                <View className="w-16 h-16 border-2 rounded-full border-primary bg-muted items-center justify-center">
                  <User color="#d71921" size={32} />
                </View>
              )}
              <View>
                <Text className="text-lg font-bold text-foreground">
                  {student.name}
                </Text>
                <Text className="text-sm text-muted-foreground">
                  RA: {student.ra}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center gap-4">
              <View className="w-16 h-16 border-2 rounded-full border-primary bg-muted items-center justify-center">
                <User color="#d71921" size={32} />
              </View>
              <View>
                <Text className="text-lg font-bold text-foreground">
                  Usuário
                </Text>
              </View>
            </View>
          )}
        </Pressable>

        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View className="p-4 border-t border-border space-y-2">
        <Pressable
          onPress={toggleColorScheme}
          className="flex-row items-center gap-3 p-2 rounded-lg hover:bg-accent"
        >
          {isDark ? (
            <Sun color="#f59e0b" size={20} />
          ) : (
            <Moon color="#6366f1" size={20} />
          )}
          <Text className="font-medium text-foreground">
            {isDark ? 'Modo Claro' : 'Modo Escuro'}
          </Text>
        </Pressable>
        
        <Pressable
          onPress={handleLogout}
          className="flex-row items-center gap-3 p-2 rounded-lg hover:bg-destructive/10"
        >
          <LogOut color="#d71921" size={20} />
          <Text className="font-medium text-destructive">
            Sair
          </Text>
        </Pressable>
      </View>
    </View>
  );
}