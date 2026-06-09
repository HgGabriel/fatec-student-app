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
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Send, ArrowLeft } from 'lucide-react-native';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMessages } from '@/hooks/useMessages';
import { getUserId } from '@/lib/userSession';
import { formatMessageTime } from '@/lib/formatters';
import { Message } from '@/types/student';

export default function MessageThreadScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  // B7: Read subjectId + pre-loaded names from route query params
  const { userId, subject: subjectId, nome, subjectName: subjectNameParam } =
    useLocalSearchParams<{
      userId: string;
      subject: string;
      nome?: string;
      subjectName?: string;
    }>();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();

  // B8: Load real currentUserId from session storage
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  useEffect(() => {
    getUserId().then(setCurrentUserId);
  }, []);

  const { messages, loading, error, sendMessage, markAsRead } = useMessages(
    userId || '',
    subjectId || ''
  );

  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  // S10: Derive contactName from messages, falling back to the param passed by
  // the list so the header renders even for a pre-loaded (empty) conversation.
  const contactName = (() => {
    if (currentUserId && messages.length > 0) {
      const msg = messages[0];
      // If I sent the first message, the contact is the recipient; else the sender
      return msg.sender.id === currentUserId ? msg.recipient.nome : msg.sender.nome;
    }
    return nome || 'Carregando...';
  })();

  // N2: Subject name for subtitle — prefer thread data, fall back to the param
  const subjectName =
    messages.length > 0 ? messages[0].subject?.nome || '' : subjectNameParam || '';

  // B9: Track which message IDs we've already attempted to mark as read
  const markedAsReadRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!currentUserId) return;
    messages.forEach((msg) => {
      if (
        msg.readAt === null &&
        msg.recipient.id === currentUserId &&
        !markedAsReadRef.current.has(msg.id)
      ) {
        markedAsReadRef.current.add(msg.id);
        markAsRead(msg.id).catch(() => {});
      }
    });
  }, [messages, currentUserId]);

  const handleSendMessage = useCallback(async () => {
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await sendMessage(userId || '', subjectId || '', newMessage.trim());
      setNewMessage('');
      // Refresh the roster so the list reflects the new last message / unread state
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  }, [newMessage, userId, subjectId, queryClient]);

  const renderMessageBubble = ({ item }: { item: Message }) => {
    // B8: Use real currentUserId for alignment
    const isCurrentUser = item.sender.id === currentUserId;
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
        <ActivityIndicator size="large" color="#B20000" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center border-b border-border bg-background px-4 py-3">
        <Pressable onPress={() => router.back()} className="mr-3 p-2">
          {/* N1: Use theme-aware color instead of hardcoded #000 */}
          <ArrowLeft color={isDark ? '#fafafa' : '#171717'} size={24} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-bold text-foreground">{contactName}</Text>
          {/* N2: Show subject name instead of fake "Online" status */}
          {subjectName ? (
            <Text className="text-xs text-muted-foreground">{subjectName}</Text>
          ) : null}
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
            placeholderTextColor={isDark ? '#71717a' : '#a1a1aa'}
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
