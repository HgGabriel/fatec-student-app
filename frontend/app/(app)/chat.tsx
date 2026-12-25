import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useColorScheme } from 'nativewind';
import Markdown from 'react-native-markdown-display';
import { useTopBar } from '@/lib/topBarContext';
import { Sparkles, Send, AlertCircle, Trash2, BookOpen } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStudent } from '@/hooks/useStudent';
import { useCreateStudyPlan } from '@/hooks/useStudyPlans';
import { presentStudyPlanNotification } from '@/lib/notifications';
import { ChatMessage } from '@/types/student';
import {
  sendMessageToGeminiStream,
  generateStudyPlanContent,
  getStudyPlanSystemPrompt,
  STUDY_PLAN_SENTINEL,
  generateMessageId,
  GeminiError,
} from '@/lib/gemini';
import { THEME } from '@/lib/theme';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Text as UiText } from '@/components/ui/text';
import { DEMO_MODE, DEMO_QUESTIONS } from '@/lib/demo';

const STUDY_PLAN_CHIP = 'Gere um plano de estudos';

export default function ChatScreen() {
  const { student, loading: studentLoading, error: studentError } = useStudent();
  const router = useRouter();
  const createStudyPlan = useCreateStudyPlan();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatMode, setChatMode] = useState<'normal' | 'studyPlan'>('normal');
  const [isClearAlertOpen, setIsClearAlertOpen] = useState(false);
  const [inputHeight, setInputHeight] = useState(44);
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  // React Native inline styles and third-party libraries (Lucide, Markdown, ActivityIndicator) 
  // might not support space-separated HSL strings or CSS variables native to NativeWind. 
  // We use direct hex values matched to the theme context.
  const inlineColors = {
    primary: '#B20000',
    foreground: isDark ? '#fafafa' : '#212121', // whiteish on dark, dark on light
    primaryForeground: '#ffffff',
    mutedForeground: isDark ? '#a1a1aa' : '#9ca3af',
  };

  // Load messages from memory
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const stored = await AsyncStorage.getItem('@chat_messages');
        if (stored) {
          setMessages(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to load messages', e);
      }
    };
    loadMessages();
  }, []);

  // Save messages to memory (including empty array to persist clears)
  useEffect(() => {
    AsyncStorage.setItem('@chat_messages', JSON.stringify(messages)).catch((e) =>
      console.error('Failed to save messages', e)
    );
  }, [messages]);

  const handleClearChat = useCallback(() => {
    setIsClearAlertOpen(true);
  }, []);

  const confirmClearChat = useCallback(async () => {
    setMessages([]);
    await AsyncStorage.removeItem('@chat_messages');
    setError(null);
    setChatMode('normal');
    setIsClearAlertOpen(false);
  }, []);

  const topBarActions = useMemo(
    () =>
      messages.length > 0 ? (
        <Pressable
          onPress={handleClearChat}
          accessibilityRole="button"
          accessibilityLabel="Limpar chat"
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full">
          <Trash2 size={20} color={inlineColors.mutedForeground} />
        </Pressable>
      ) : null,
    [messages.length, handleClearChat, inlineColors.mutedForeground]
  );

  useTopBar({
    title: 'IA Fatec',
    subtitle: 'Seu assistente acadêmico inteligente',
    collapsible: false,
    actions: topBarActions,
  });

  // Cria o plano a partir da conversa, dispara a notificação e adiciona o card.
  const finalizeStudyPlan = async (planHistory: ChatMessage[]) => {
    if (!student) return;
    const draft = await generateStudyPlanContent(student, planHistory);
    const plan = await createStudyPlan.mutateAsync({
      subjectCode: draft.subjectCode,
      diagnostico: draft.diagnostico,
      topicos: draft.topicos,
      acoes: draft.acoes,
      cargaHoraria: draft.cargaHoraria,
    });

    const subjectName = plan.subject?.nome ?? 'sua disciplina';
    await presentStudyPlanNotification(plan._id, subjectName);

    const card: ChatMessage = {
      id: generateMessageId(),
      role: 'assistant',
      content: `✅ Plano de estudos de **${subjectName}** criado! Ele também está disponível na aba **Notificações**.`,
      timestamp: new Date(),
      studyPlanId: plan._id,
    };
    setMessages((prev) => [card, ...prev]);
  };

  const handleSendMessage = async (textToSubmit?: string, forceStudyPlan?: boolean) => {
    const finalContent = typeof textToSubmit === 'string' ? textToSubmit.trim() : inputText.trim();
    if (!finalContent || !student || isLoading) return;

    const studyPlanActive = forceStudyPlan || chatMode === 'studyPlan';

    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: 'user',
      content: finalContent,
      timestamp: new Date(),
    };

    // Histórico em ordem cronológica (o estado é newest-first por causa do inverted list)
    const chronologicalHistory = [...messages].reverse();

    // Add user message immediately (inverted)
    setMessages((prev) => [userMessage, ...prev]);
    setInputText('');
    setError(null);
    setIsLoading(true);

    try {
      console.log('💬 [Chat] Sending message to Gemini...');

      // Create an empty assistant message first
      const assistantMessageId = generateMessageId();
      setMessages((prev) => [
        {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          timestamp: new Date(),
        },
        ...prev,
      ]);

      // Stream the response from Gemini (system prompt diferente no modo plano)
      const systemPrompt = studyPlanActive ? getStudyPlanSystemPrompt(student) : undefined;
      const stream = sendMessageToGeminiStream(
        userMessage.content,
        student,
        chronologicalHistory,
        systemPrompt
      );
      let fullResponse = '';

      for await (const chunk of stream) {
        fullResponse += chunk;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: fullResponse } : msg
          )
        );
      }

      console.log('✅ [Chat] Response received and displayed');

      // Modo plano: a IA sinalizou que tem o suficiente → gerar e salvar o plano
      if (studyPlanActive && fullResponse.includes(STUDY_PLAN_SENTINEL)) {
        const cleaned = fullResponse.split(STUDY_PLAN_SENTINEL)[0].trim();
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: cleaned } : msg
          )
        );

        try {
          await finalizeStudyPlan([...chronologicalHistory, userMessage]);
        } catch (planErr) {
          console.error('❌ [Chat] Erro ao gerar plano:', planErr);
          const ge = planErr as GeminiError;
          const errMsg: ChatMessage = {
            id: generateMessageId(),
            role: 'assistant',
            content: `❌ ${ge.message || 'Não consegui montar o plano de estudos. Tente novamente.'}`,
            timestamp: new Date(),
          };
          setMessages((prev) => [errMsg, ...prev]);
        } finally {
          setChatMode('normal');
        }
      }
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
      setMessages((prev) => [errorMessage, ...prev]);
      if (studyPlanActive) setChatMode('normal');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: any) => {
    if (Platform.OS === 'web') {
      if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';

    const markdownStyles = {
      body: {
        color: isUser ? inlineColors.primaryForeground : inlineColors.foreground,
        fontSize: 15,
        lineHeight: 23,
      },
      paragraph: {
        marginTop: 0,
        marginBottom: 12,
        flexWrap: 'wrap',
      },
      strong: {
        fontWeight: 'bold',
        color: isUser ? inlineColors.primaryForeground : inlineColors.foreground,
      },
      em: {
        fontStyle: 'italic',
        color: isUser ? inlineColors.primaryForeground : inlineColors.foreground,
      },
      link: {
        color: isUser ? inlineColors.primaryForeground : inlineColors.primary,
        textDecorationLine: 'underline',
      },
      list_item: {
        marginVertical: 4,
      },
      bullet_list: {
        marginVertical: 8,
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
            isUser ? 'rounded-tr-sm bg-primary' : 'rounded-tl-sm bg-secondary'
          }`}
          style={{ maxWidth: '80%' }}>
          <Markdown style={markdownStyles as any}>{item.content}</Markdown>

          {item.studyPlanId && (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/plano/[id]', params: { id: item.studyPlanId! } })
              }
              accessibilityRole="button"
              accessibilityLabel="Ver plano de estudos"
              className="mt-2 flex-row items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 active:opacity-80">
              <BookOpen size={16} color={inlineColors.primaryForeground} />
              <Text className="text-sm font-semibold text-primary-foreground">Ver plano</Text>
            </Pressable>
          )}

          <Text className={`mt-1 text-xs ${isUser ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
            {new Date(item.timestamp).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  const promptChips = DEMO_MODE ? DEMO_QUESTIONS.map((q) => q.question) : [
    STUDY_PLAN_CHIP,
    "Resuma os Avisos Oficiais",
    "Quantas faltas posso ter?",
    "Analise meu Cronograma nesta semana"
  ];

  const handleChipPress = (chip: string) => {
    if (chip === STUDY_PLAN_CHIP) {
      setChatMode('studyPlan');
      handleSendMessage(chip, true);
    } else {
      handleSendMessage(chip);
    }
  };

  const renderEmptyState = () => (
    <View className="flex-1 items-center justify-center gap-4 px-6 py-12">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <Sparkles size={32} color={inlineColors.primary} />
      </View>
      <Text className="text-center text-xl font-bold text-foreground">
        Assistente Acadêmico
      </Text>
      <Text className="max-w-xs text-center text-muted-foreground mb-6">
        Pergunte sobre notas, faltas, cronograma ou dúvidas institucionais. Direto ao ponto.
      </Text>
      {!DEMO_MODE && (
      <View className="flex-row flex-wrap justify-center gap-2">
        {promptChips.map((chip, index) => {
          const isPlanChip = chip === STUDY_PLAN_CHIP;
          return (
            <Pressable
              key={index}
              onPress={() => handleChipPress(chip)}
              className={`flex-row items-center gap-1.5 rounded-full border px-4 py-2 ${
                isPlanChip ? 'border-primary bg-primary/10' : 'border-border bg-secondary/50'
              }`}
            >
              {isPlanChip && <BookOpen size={14} color={inlineColors.primary} />}
              <Text
                className={`text-sm font-medium text-center ${
                  isPlanChip ? 'text-primary' : 'text-foreground'
                }`}
              >
                {chip}
              </Text>
            </Pressable>
          );
        })}
      </View>
      )}
    </View>
  );

  const renderLoadingIndicator = () => (
    <View className="mb-4 flex-row justify-start">
      <View className="max-w-[80%] rounded-2xl rounded-tl-sm bg-secondary px-4 py-3">
        <View className="flex-row items-center space-x-2">
          <ActivityIndicator size="small" color={inlineColors.primary} />
          <Text className="ml-2 text-muted-foreground">Pensando...</Text>
        </View>
      </View>
    </View>
  );

  // Loading state
  if (studentLoading) {
    return (
      <View className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#B20000" />
          <Text className="mt-4 text-muted-foreground">Carregando seus dados...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (studentError || !student) {
    return (
      <View className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <AlertCircle size={48} color="#B20000" />
          <Text className="mt-4 text-center text-lg font-semibold text-foreground">
            Erro ao carregar dados
          </Text>
          <Text className="mt-2 text-center text-muted-foreground">
            {studentError?.message || 'Não foi possível carregar suas informações.'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 56 + insets.top : 0}>
        <View className="w-full max-w-3xl mx-auto flex-1 px-4 pt-2">

          {/* Error banner */}
          {error && (
            <View className="mb-2 rounded-lg bg-red-50 p-3">
              <Text className="text-sm text-red-800">{error}</Text>
            </View>
          )}

          {/* Messages list */}
          <FlatList
            ref={flatListRef}
            key={messages.length > 0 ? 'inverted-list' : 'normal-list'}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={renderEmptyState}
            ListHeaderComponent={isLoading ? renderLoadingIndicator : null}
            contentContainerStyle={{
              flexGrow: 1,
              paddingVertical: 8,
            }}
            showsVerticalScrollIndicator={false}
            inverted={messages.length > 0}
            keyboardShouldPersistTaps="handled"
          />

          {/* Input area (na demonstração, perguntas prontas no lugar do campo de texto) */}
          {DEMO_MODE ? (
            <View
              className="border-t border-border pt-3 px-2 gap-2"
              style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
              <Text className="text-xs text-muted-foreground">
                Demonstração: escolha uma pergunta para ver como a IA Fatec responde.
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {promptChips.map((chip) => (
                  <Pressable
                    key={chip}
                    onPress={() => handleChipPress(chip)}
                    disabled={isLoading}
                    accessibilityRole="button"
                    className={`rounded-full border border-border bg-secondary/50 px-4 py-2 ${isLoading ? 'opacity-50' : ''}`}>
                    <Text className="text-sm font-medium text-foreground">{chip}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
          <View
            className="border-t border-border pt-3 px-2 flex-row items-center gap-2"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
            <TextInput
              className="flex-1 rounded-3xl bg-secondary px-4 py-3 text-base text-foreground max-h-[120px] border border-transparent focus:border-primary/30 focus:bg-background"
              placeholder="Digite sua mensagem..."
              placeholderTextColor={inlineColors.mutedForeground}
              value={inputText}
              onChangeText={setInputText}
              onKeyPress={handleKeyPress}
              editable={!isLoading}
              multiline
              maxLength={500}
              onContentSizeChange={(e) => {
                setInputHeight(e.nativeEvent.contentSize.height);
              }}
              style={[
                { textAlignVertical: 'top' },
                Platform.OS === 'web'
                  ? {
                      outlineStyle: 'none',
                      resize: 'none',
                      height: Math.max(44, inputHeight),
                      overflowY: inputHeight >= 120 ? 'auto' : 'hidden',
                    } as any
                  : {}
              ]}
            />
            <Pressable
              onPress={() => handleSendMessage()}
              disabled={!inputText.trim() || isLoading}
              accessibilityRole="button"
              accessibilityLabel="Enviar Mensagem"
              accessibilityState={{ disabled: isLoading || !inputText.trim() }}
              className={`min-h-[44px] min-w-[44px] h-11 w-11 items-center justify-center rounded-full ${
                inputText.trim() && !isLoading ? 'bg-primary' : 'bg-secondary'
              }`}>
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Send size={20} color={inputText.trim() ? inlineColors.primaryForeground : inlineColors.mutedForeground} />
              )}
            </Pressable>
          </View>
          )}
        </View>
      </KeyboardAvoidingView>

      <AlertDialog open={isClearAlertOpen} onOpenChange={setIsClearAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar Histórico</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja apagar todo o histórico de mensagens? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <UiText>Cancelar</UiText>
            </AlertDialogCancel>
            <AlertDialogAction className="bg-destructive active:bg-destructive/90" onPress={confirmClearChat}>
              <UiText className="text-white font-semibold">Limpar</UiText>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </View>
  );
}
