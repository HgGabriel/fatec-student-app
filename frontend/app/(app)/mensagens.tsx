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
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/formatters';

interface Thread {
  userId: string;
  userName: string;
  userEmail: string;
  subjectId: string;
  subjectName: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export default function MensagensScreen() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/messages/threads');
      setThreads(response.data.threads || []);
    } catch (err: any) {
      const message = err.response?.data?.message || 'Erro ao buscar conversas';
      setError(message);
      console.error('Error fetching threads:', message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  // B10: Propagate subjectId via query param when navigating to thread
  const handleThreadPress = (thread: Thread) => {
    router.push({
      pathname: '/(app)/mensagens/[userId]',
      params: { userId: thread.userId, subject: thread.subjectId },
    });
  };

  if (loading && threads.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <PageHeader title="Mensagens" subtitle="Suas conversas com professores e colegas" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#d71921" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <FlashList
        data={threads}
        estimatedItemSize={80}
        keyExtractor={(item) => `${item.userId}-${item.subjectId}`}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleThreadPress(item)}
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
                  {formatRelativeTime(new Date(item.lastMessageTime))}
                </Text>
              </View>
              <Text className="text-xs text-primary mb-0.5">{item.subjectName}</Text>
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
