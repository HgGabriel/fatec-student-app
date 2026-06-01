/**
 * Mensagens Screen
 *
 * Pre-loads a conversation entry for every teacher of the student's enrolled
 * subjects — even with zero messages exchanged. Conversations with history show
 * the last message and unread count; empty ones invite starting the conversation.
 *
 * @screen mensagens
 */

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useTopBar, useTopBarScrollCallback } from '@/lib/topBarContext';
import { useConversations } from '@/hooks/useConversations';
import { formatRelativeTime } from '@/lib/formatters';
import { Conversation } from '@/types/student';

export default function MensagensScreen() {
  const { conversations, loading, error, refetch } = useConversations();

  useTopBar({ title: 'Mensagens', subtitle: 'Suas conversas com professores' });
  const scrollHandler = useTopBarScrollCallback();

  // Propagate userId + subjectId + names so the thread header renders even with
  // zero messages (the detail screen can't derive them from an empty thread).
  const handleConversationPress = (item: Conversation) => {
    router.push({
      pathname: '/(app)/mensagens/[userId]',
      params: {
        userId: item.userId,
        subject: item.subjectId,
        nome: item.userName,
        subjectName: item.subjectName,
      },
    });
  };

  if (loading && conversations.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#B20000" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <FlashList
        data={conversations}
        estimatedItemSize={80}
        keyExtractor={(item) => `${item.userId}-${item.subjectId}`}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        refreshControl={
          <RefreshControl
            refreshing={loading && conversations.length > 0}
            onRefresh={refetch}
            tintColor="#B20000"
          />
        }
        renderItem={({ item }) => {
          const hasMessages = item.lastMessageTime !== null;
          return (
            <Pressable
              onPress={() => handleConversationPress(item)}
              className="flex-row items-center border-b border-border bg-background px-4 py-4 active:bg-secondary"
            >
              {/* Avatar Placeholder */}
              <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-primary">
                <MessageCircle color="white" size={24} />
              </View>

              {/* Conversation Info */}
              <View className="flex-1">
                <View className="flex-row items-center justify-between">
                  <Text className="font-semibold text-foreground">{item.userName}</Text>
                  {hasMessages && (
                    <Text className="text-xs text-muted-foreground">
                      {formatRelativeTime(new Date(item.lastMessageTime as string))}
                    </Text>
                  )}
                </View>
                <Text className="mb-0.5 text-xs text-primary">{item.subjectName}</Text>
                {hasMessages ? (
                  <Text
                    numberOfLines={1}
                    className={`text-sm ${
                      item.unreadCount > 0
                        ? 'font-semibold text-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {item.lastMessage}
                  </Text>
                ) : (
                  <Text numberOfLines={1} className="text-sm italic text-muted-foreground">
                    Sem mensagens ainda · toque para conversar
                  </Text>
                )}
              </View>

              {/* Unread Badge */}
              {item.unreadCount > 0 && (
                <View className="ml-2 h-6 w-6 items-center justify-center rounded-full bg-primary">
                  <Text className="text-xs font-bold text-white">{item.unreadCount}</Text>
                </View>
              )}
            </Pressable>
          );
        }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          error ? (
            <View className="bg-destructive/10 px-4 py-3">
              <Text className="text-sm text-destructive">{error.message}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-6 py-20">
            <MessageCircle color="#a1a1aa" size={48} className="mb-4" />
            <Text className="mb-2 text-lg font-semibold text-foreground">Nenhum professor</Text>
            <Text className="text-center text-muted-foreground">
              Suas conversas com professores aparecerão aqui assim que você estiver
              matriculado em disciplinas.
            </Text>
          </View>
        }
      />
    </View>
  );
}
