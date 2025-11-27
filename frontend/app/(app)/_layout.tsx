import { Drawer } from 'expo-router/drawer';
import { useColorScheme } from 'nativewind';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CustomDrawerContent } from '@/components/CustomDrawerContent';
import {
  Home,
  FileText,
  Calendar,
  BookOpen,
  UserCircle,
  CheckSquare,
  Bell,
} from 'lucide-react-native';
import { TouchableOpacity, View } from 'react-native';

export default function AppLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Drawer
        drawerContent={(props) => <CustomDrawerContent {...props} />}
        screenOptions={{
          headerShown: true,
          drawerActiveTintColor: '#d71921',
          drawerInactiveTintColor: isDark ? '#d4d4d4' : '#737373',
          headerStyle: {
            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
          },
          headerTintColor: isDark ? '#f0f0f0' : '#212121',
          drawerStyle: {
            paddingBottom: 20,
          },
        }}>
        <Drawer.Screen
          name="dashboard"
          options={{
            title: 'Dashboard',
            drawerIcon: ({ color, size }) => <Home color={color} size={size} />,
            headerRight: () => (
              <TouchableOpacity style={{ marginRight: 16 }}>
                <View style={{ position: 'relative' }}>
                  <Bell size={24} color={isDark ? '#f0f0f0' : '#212121'} />
                  <View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      height: 10,
                      width: 10,
                      borderRadius: 5,
                      backgroundColor: '#d71921',
                      borderWidth: 2,
                      borderColor: isDark ? '#1a1a1a' : '#ffffff',
                    }}
                  />
                </View>
              </TouchableOpacity>
            ),
          }}
        />
        <Drawer.Screen
          name="notas"
          options={{
            title: 'Notas',
            drawerIcon: ({ color, size }) => <FileText color={color} size={size} />,
            headerRight: () => (
              <TouchableOpacity style={{ marginRight: 16 }}>
                <View style={{ position: 'relative' }}>
                  <Bell size={24} color={isDark ? '#f0f0f0' : '#212121'} />
                  <View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      height: 10,
                      width: 10,
                      borderRadius: 5,
                      backgroundColor: '#d71921',
                      borderWidth: 2,
                      borderColor: isDark ? '#1a1a1a' : '#ffffff',
                    }}
                  />
                </View>
              </TouchableOpacity>
            ),
          }}
        />
        <Drawer.Screen
          name="presenca"
          options={{
            title: 'Presença',
            drawerIcon: ({ color, size }) => <CheckSquare color={color} size={size} />,
            headerRight: () => (
              <TouchableOpacity style={{ marginRight: 16 }}>
                <View style={{ position: 'relative' }}>
                  <Bell size={24} color={isDark ? '#f0f0f0' : '#212121'} />
                  <View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      height: 10,
                      width: 10,
                      borderRadius: 5,
                      backgroundColor: '#d71921',
                      borderWidth: 2,
                      borderColor: isDark ? '#1a1a1a' : '#ffffff',
                    }}
                  />
                </View>
              </TouchableOpacity>
            ),
          }}
        />
        <Drawer.Screen
          name="disciplinas"
          options={{
            title: 'Disciplinas',
            drawerIcon: ({ color, size }) => <BookOpen color={color} size={size} />,
          }}
        />
        <Drawer.Screen
          name="calendario"
          options={{
            title: 'Calendário',
            drawerIcon: ({ color, size }) => <Calendar color={color} size={size} />,
            headerRight: () => (
              <TouchableOpacity style={{ marginRight: 16 }}>
                <View style={{ position: 'relative' }}>
                  <Bell size={24} color={isDark ? '#f0f0f0' : '#212121'} />
                  <View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      height: 10,
                      width: 10,
                      borderRadius: 5,
                      backgroundColor: '#d71921',
                      borderWidth: 2,
                      borderColor: isDark ? '#1a1a1a' : '#ffffff',
                    }}
                  />
                </View>
              </TouchableOpacity>
            ),
          }}
        />
        <Drawer.Screen
          name="perfil"
          options={{
            title: 'Perfil',
            drawerIcon: ({ color, size }) => <UserCircle color={color} size={size} />,
            drawerItemStyle: { display: 'none' },
          }}
        />
        <Drawer.Screen
          name="disciplina/[id]"
          options={{
            drawerItemStyle: { display: 'none' },
            headerTitle: '', // Hide default header title if needed, or let the screen handle it
            headerShown: false, // The screen has its own header
          }}
        />
      </Drawer>
    </GestureHandlerRootView>
  );
}
