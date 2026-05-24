/**
 * Message Thread Screen
 *
 * Displays conversation between authenticated user and another user within a subject.
 * Shows message history and allows sending new messages.
 *
 * @screen mensagens/[userId]
 */

import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Send, ArrowLeft } from 'lucide-react-native';
import { useState, useCallback, useEffect } from 'react';
import { useMessages } from '@/hooks/useMessages';
import { Message } from '@/types/student';

export default function MessageThreadScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { width } = useWindowDimensions();

  // TODO: Get subjectId from route params or from context
  const subjectId = ''; // Placeholder

  const { messages, loading, error, sendMessage, markAsRead } = useMessages(
    userId || '',
    subjectId
  );

  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [contactName, setContactName] = useState('Professor');

  // Mark messages as read when viewing thread
  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.readAt === null && msg.recipient.id === 'currentUserId') {
        markAsRead(msg.id).catch(() => {});
      }
    });
  }, [messages]);

  const handleSendMessage = useCallback(async () => {
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await sendMessage(userId || '', subjectId, newMessage.trim());
      setNewMessage('');
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  }, [newMessage, userId, subjectId]);

  const formatMessageTime = (createdAt: string) => {
    const date = new Date(createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    }
    return date.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' });
  };

  const renderMessageBubble = ({ item }: { item: Message }) => {
    const isCurrentUser = item.sender.id === 'currentUserId'; // TODO: Get from auth context
    return (
      <View
        className={`flex-row px-4 py-2 ${
          isCurrentUser ? 'justify-end' : 'justify-start'
        }`}
      >
        <View
          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
            isCurrentUser
              ? 'bg-primary'
              : 'bg-secondary'
          }`}
        >
          <Text className={isCurrentUser ? 'text-white' : 'text-foreground'}>
            {item.content}
          </Text>
          <Text
            className={`mt-1 text-xs ${
              isCurrentUser ? 'text-blue-100' : 'text-muted-foreground'
            }`}
          >
            {formatMessageTime(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  if (loading && messages.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#d71921" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center border-b border-border bg-background px-4 py-3">
        <Pressable onPress={() => router.back()} className="mr-3 p-2">
          <ArrowLeft color="#000" size={24} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-bold text-foreground">{contactName}</Text>
          <Text className="text-xs text-muted-foreground">Online</Text>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100}
        className="flex-1"
      >
        <FlashList
          data={messages}
          estimatedItemSize={80}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageBubble}
          contentContainerStyle={{ padding: 8, paddingBottom: 8 }}
          showsVerticalScrollIndicator={false}
          inverted
          ListEmptyComponent={
            <View className="items-center justify-center py-10">
              <Text className="text-muted-foreground">Nenhuma mensagem ainda</Text>
            </View>
          }
        />

        {/* Message Input */}
        <View className="flex-row items-end border-t border-border bg-background px-4 py-3">
          <TextInput
            className="flex-1 max-h-32 rounded-full border border-border bg-secondary px-4 py-3 text-foreground"
            placeholder="Digite sua mensagem..."
            placeholderTextColor="#a1a1aa"
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            maxLength={2000}
            editable={!sending}
          />
          <Pressable
            onPress={handleSendMessage}
            disabled={!newMessage.trim() || sending}
            className="ml-3 items-center justify-center rounded-full bg-primary p-3 active:opacity-70 disabled:opacity-50"
          >
            <Send color="white" size={20} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
