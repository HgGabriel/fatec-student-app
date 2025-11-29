import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { PageHeader } from '@/components/ui/PageHeader';
import { Sparkles, Send, AlertCircle } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useRef, useEffect } from 'react';
import { useStudent } from '@/hooks/useStudent';
import { ChatMessage } from '@/types/student';
import { sendMessageToGemini, generateMessageId, GeminiError } from '@/lib/gemini';

export default function ChatScreen() {
  const { student, loading: studentLoading, error: studentError } = useStudent();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  // Auto-limit messages to 50 for performance
  useEffect(() => {
    if (messages.length > 50) {
      console.log('🧹 [Chat] Auto-cleaning messages, keeping last 40');
      setMessages((prev) => prev.slice(-40));
    }
  }, [messages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log('🧹 [Chat] Component unmounted, clearing messages');
      setMessages([]);
      setError(null);
    };
  }, []);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !student || isLoading) return;

    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: 'user',
      content: inputText.trim(),
      timestamp: new Date(),
    };

    // Add user message immediately
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setError(null);
    setIsLoading(true);

    try {
      console.log('💬 [Chat] Sending message to Gemini...');

      // Send to Gemini with student context and history
      const response = await sendMessageToGemini(userMessage.content, student, messages);

      // Add assistant response
      const assistantMessage: ChatMessage = {
        id: generateMessageId(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      console.log('✅ [Chat] Response received and displayed');
    } catch (err) {
      console.error('❌ [Chat] Error:', err);
      const geminiError = err as GeminiError;
      setError(geminiError.message || 'Erro ao enviar mensagem');

      // Show error message in chat
      const errorMessage: ChatMessage = {
        id: generateMessageId(),
        role: 'assistant',
        content: `❌ ${geminiError.message || 'Erro ao processar sua mensagem. Tente novamente.'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';

    const markdownStyles = {
      body: {
        color: isUser ? '#FFFFFF' : '#212121',
        fontSize: 16,
        fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
      },
      paragraph: {
        marginTop: 0,
        marginBottom: 0,
        flexWrap: 'wrap',
      },
      strong: {
        fontWeight: 'bold',
        color: isUser ? '#FFFFFF' : '#212121',
      },
      em: {
        fontStyle: 'italic',
        color: isUser ? '#FFFFFF' : '#212121',
      },
      link: {
        color: isUser ? '#FFFFFF' : '#d71921',
        textDecorationLine: 'underline',
      },
      list_item: {
        marginVertical: 2,
      },
      bullet_list: {
        marginVertical: 4,
      },
      code_inline: {
        backgroundColor: isUser ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)',
        borderRadius: 4,
        paddingHorizontal: 4,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      },
    };

    return (
      <View className={`mb-4 flex-row ${isUser ? 'justify-end' : 'justify-start'}`}>
        <View
          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
            isUser ? 'rounded-tr-sm bg-primary' : 'rounded-tl-sm bg-gray-100'
          }`}
          style={{ maxWidth: '80%' }}>
          <Markdown style={markdownStyles as any}>{item.content}</Markdown>
          <Text className={`mt-1 text-xs ${isUser ? 'text-white/70' : 'text-muted-foreground'}`}>
            {new Date(item.timestamp).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View className="flex-1 items-center justify-center gap-4 space-y-4 px-6 py-12">
      <View className="h-24 w-24 items-center justify-center rounded-full bg-primary/10">
        <Sparkles size={48} color="#d71921" />
      </View>
      <Text className="text-center text-xl font-bold text-foreground">
        Como posso ajudar você hoje?
      </Text>
      <Text className="max-w-xs text-center text-muted-foreground">
        Pergunte sobre suas notas, horários, faltas ou tire dúvidas sobre as disciplinas.
      </Text>
      {student && (
        <View className="mt-4 rounded-lg bg-gray-50 p-4">
          <Text className="text-sm text-muted-foreground">💡 Exemplos de perguntas:</Text>
          <Text className="mt-2 text-sm text-foreground">• "Quais são minhas disciplinas?"</Text>
          <Text className="text-sm text-foreground">• "Como está minha frequência?"</Text>
          <Text className="text-sm text-foreground">• "Em qual matéria preciso melhorar?"</Text>
        </View>
      )}
    </View>
  );

  const renderLoadingIndicator = () => (
    <View className="mb-4 flex-row justify-start">
      <View className="max-w-[80%] rounded-2xl rounded-tl-sm bg-gray-100 px-4 py-3">
        <View className="flex-row items-center space-x-2">
          <ActivityIndicator size="small" color="#d71921" />
          <Text className="ml-2 text-muted-foreground">Pensando...</Text>
        </View>
      </View>
    </View>
  );

  // Loading state
  if (studentLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#d71921" />
          <Text className="mt-4 text-muted-foreground">Carregando seus dados...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (studentError || !student) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <AlertCircle size={48} color="#d71921" />
          <Text className="mt-4 text-center text-lg font-semibold text-foreground">
            Erro ao carregar dados
          </Text>
          <Text className="mt-2 text-center text-muted-foreground">
            {studentError?.message || 'Não foi possível carregar suas informações.'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        <View className="flex-1 px-4 pt-2">
          <PageHeader title="IA Fatec" subtitle="Seu assistente acadêmico inteligente" />

          {/* Error banner */}
          {error && (
            <View className="mb-2 rounded-lg bg-red-50 p-3">
              <Text className="text-sm text-red-800">{error}</Text>
            </View>
          )}

          {/* Messages list */}
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={renderEmptyState}
            ListFooterComponent={isLoading ? renderLoadingIndicator : null}
            contentContainerStyle={{
              flexGrow: 1,
              paddingVertical: 8,
            }}
            showsVerticalScrollIndicator={false}
          />

          {/* Input area */}
          <View className="border-t border-gray-200 pb-6 pt-3">
            <View className="flex-row items-center gap-2 space-x-2">
              <TextInput
                className="flex-1 rounded-full bg-gray-100 px-4 py-3 text-base text-foreground"
                placeholder="Digite sua mensagem..."
                placeholderTextColor="#9ca3af"
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={handleSendMessage}
                editable={!isLoading}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                onPress={handleSendMessage}
                disabled={!inputText.trim() || isLoading}
                className={`h-12 w-12 items-center justify-center rounded-full ${
                  inputText.trim() && !isLoading ? 'bg-primary' : 'bg-gray-200'
                }`}>
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Send size={20} color={inputText.trim() ? '#fff' : '#9ca3af'} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
