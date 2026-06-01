import React, { useState } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Home, FileText, CheckSquare, BookOpen, Sparkles, LogOut, ChevronLeft, Menu, MessageCircle } from 'lucide-react-native';
import { removeToken } from '@/lib/auth';
import { getSavedPushTokenId, deleteTokenFromBackend } from '@/lib/notifications';
import { useColorScheme } from 'nativewind';

const MENU_ITEMS = [
  { name: 'dashboard', title: 'Início', icon: Home, path: '/dashboard' },
  { name: 'notas', title: 'Notas', icon: FileText, path: '/notas' },
  { name: 'presenca', title: 'Presença', icon: CheckSquare, path: '/presenca' },
  { name: 'mensagens', title: 'Mensagens', icon: MessageCircle, path: '/mensagens' },
  { name: 'disciplinas', title: 'Disciplinas', icon: BookOpen, path: '/disciplinas' },
  { name: 'chat', title: 'IA Fatec', icon: Sparkles, path: '/chat' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(true);
  const { colorScheme } = useColorScheme();

  const logoSource = colorScheme === 'dark'
    ? require('@/assets/logo_fatec_br.png')
    : require('@/assets/logo_fatec_cor.png');

  const handleLogout = async () => {
    try {
      const pushTokenId = await getSavedPushTokenId();
      if (pushTokenId) {
        await deleteTokenFromBackend(pushTokenId);
      }
    } catch (error) {
      console.error('Error during logout notifications cleanup:', error);
    }
    await removeToken();
    router.replace('/');
  };

  return (
    <View className={`bg-card border-r border-border/40 h-full flex-col hidden md:flex transition-all duration-300 ${isOpen ? 'w-64 p-4' : 'w-20 p-4 items-center'}`}>
      <View className={`mb-8 flex-row items-center border-b border-border/20 pb-6 ${isOpen ? 'justify-between w-full' : 'justify-center w-full'}`}>
        {isOpen && (
          <View className="py-1">
            <Image
              source={logoSource}
              style={{ width: 120, height: 36 }}
              resizeMode="contain"
            />
          </View>
        )}
        <Pressable 
          onPress={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl hover:bg-accent/50 transition-colors"
        >
          {isOpen ? <ChevronLeft size={24} color="#737373" /> : <Menu size={24} color="#737373" />}
        </Pressable>
      </View>
      
      <View className="flex-1 gap-2 w-full">
        {MENU_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.name}
              onPress={() => router.push(item.path as any)}
              className={`flex-row items-center rounded-xl transition-colors ${isActive ? 'bg-primary/10' : 'hover:bg-accent/50'} ${isOpen ? 'p-4 gap-4' : 'p-3 justify-center'}`}>
              <Icon color={isActive ? '#B20000' : '#737373'} size={24} />
              {isOpen && (
                <Text className={`text-base font-semibold ${isActive ? 'text-primary' : 'text-foreground/70'}`}>
                  {item.title}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      
      <Pressable 
        onPress={handleLogout} 
        className={`flex-row items-center hover:bg-destructive/10 rounded-xl mt-auto transition-colors w-full ${isOpen ? 'p-4 gap-4' : 'p-3 justify-center'}`}>
        <LogOut color="#B20000" size={24} />
        {isOpen && <Text className="text-base font-semibold text-destructive">Sair</Text>}
      </Pressable>
    </View>
  );
}
