import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Home, FileText, CheckSquare, BookOpen, Sparkles, LogOut } from 'lucide-react-native';

const MENU_ITEMS = [
  { name: 'dashboard', title: 'Início', icon: Home, path: '/dashboard' },
  { name: 'notas', title: 'Notas', icon: FileText, path: '/notas' },
  { name: 'presenca', title: 'Presença', icon: CheckSquare, path: '/presenca' },
  { name: 'disciplinas', title: 'Disciplinas', icon: BookOpen, path: '/disciplinas' },
  { name: 'chat', title: 'IA Fatec', icon: Sparkles, path: '/chat' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <View className="w-64 bg-card border-r border-border/40 p-4 h-full flex-col hidden md:flex">
      <View className="mb-8 p-4 items-center border-b border-border/20 pb-6">
        <Text className="text-3xl font-extrabold text-primary tracking-tight">FATEC</Text>
        <Text className="text-xs font-medium text-muted-foreground uppercase tracking-widest mt-1">Portal Acadêmico</Text>
      </View>
      <View className="flex-1 gap-2">
        {MENU_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.name}
              onPress={() => router.push(item.path as any)}
              className={`flex-row items-center gap-4 p-4 rounded-xl transition-colors ${isActive ? 'bg-primary/10' : 'hover:bg-accent/50'}`}>
              <Icon color={isActive ? '#d71921' : '#737373'} size={24} />
              <Text className={`text-base font-semibold ${isActive ? 'text-primary' : 'text-foreground/70'}`}>
                {item.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable 
        onPress={() => router.replace('/')} 
        className="flex-row items-center gap-4 p-4 hover:bg-destructive/10 rounded-xl mt-auto transition-colors">
        <LogOut color="#d71921" size={24} />
        <Text className="text-base font-semibold text-destructive">Sair</Text>
      </Pressable>
    </View>
  );
}
