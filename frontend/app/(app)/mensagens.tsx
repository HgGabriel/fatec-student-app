/**
 * Mensagens Screen
 *
 * Displays list of message threads with other users grouped by contact.
 * Tap on a thread to open the conversation detail.
 *
 * @screen mensagens
 */

import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { PageHeader } from '@/components/ui/PageHeader';
import { useState, useEffect } from 'react';

interface Thread {
  userId: string;
  userName: string;
  lastMessage: string;
  lastMessageTime: Date;
  unreadCount: number;
}

export default function MensagensScreen() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // TODO: Fetch threads from API after backend endpoint for listing is implemented
    // For now, show empty state with instructions
    setLoading(false);
  }, []);

  const handleThreadPress = (userId: string) => {
    router.push({
      pathname: '/(app)/mensagens/[userId]',
      params: { userId },
    });
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}m atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays}d atrás`;

    return date.toLocaleDateString('pt-BR');
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <FlashList
        data={threads}
        estimatedItemSize={80}
        keyExtractor={(item) => item.userId}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleThreadPress(item.userId)}
            className="flex-row items-center border-b border-border bg-background px-4 py-4 active:bg-secondary"
          >
            {/* Avatar Placeholder */}
            <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-primary">
              <MessageCircle color="white" size={24} />
            </View>

            {/* Thread Info */}
            <View className="flex-1">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-foreground">{item.userName}</Text>
                <Text className="text-xs text-muted-foreground">
                  {formatTime(item.lastMessageTime)}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className={`text-sm ${
                  item.unreadCount > 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                }`}
              >
                {item.lastMessage}
              </Text>
            </View>

            {/* Unread Badge */}
            {item.unreadCount > 0 && (
              <View className="ml-2 h-6 w-6 items-center justify-center rounded-full bg-primary">
                <Text className="text-xs font-bold text-white">{item.unreadCount}</Text>
              </View>
            )}
          </Pressable>
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <PageHeader title="Mensagens" subtitle="Suas conversas com professores e colegas" />
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-6 py-20">
            <MessageCircle color="#a1a1aa" size={48} className="mb-4" />
            <Text className="mb-2 text-lg font-semibold text-foreground">Sem mensagens</Text>
            <Text className="text-center text-muted-foreground">
              Suas conversas aparecerão aqui. {'\n'} Inicie uma nova conversa com um professor ou
              colega.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
