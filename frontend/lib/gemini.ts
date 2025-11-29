import axios, { AxiosError } from 'axios';
import { Student } from '@/types/student';

// Gemini API Configuration
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_API_URL = process.env.EXPO_PUBLIC_GEMINI_API_URL;
const GEMINI_TIMEOUT = 30000;
/**
 * Chat message interface
 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

/**
 * Gemini API request structure
 */
interface GeminiRequest {
  contents: Array<{
    role: string;
    parts: Array<{ text: string }>;
  }>;
  generationConfig?: {
    temperature: number;
    maxOutputTokens: number;
  };
}

/**
 * Gemini API response structure
 */
interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
      role: string;
    };
    finishReason: string;
  }>;
}

/**
 * Gemini API error
 */
export interface GeminiError {
  message: string;
  code?: string;
  status?: number;
}

/**
 * Build system prompt with student context
 */
const buildSystemPrompt = (student: Student): string => {
  const subjectsList = student.subjects
    .map((s) => `- ${s.subject.name} (${s.subject.code}) - Prof. ${s.professor}`)
    .join('\n');

  return `Você é um assistente de IA especializado em suporte acadêmico para o aluno:
- Nome: ${student.name}
- Curso: ${student.courseName}
- Progresso no Curso: ${student.courseProgress}%
- Média Geral: ${student.averageGrade.toFixed(2)}
- Taxa de Presença: ${student.attendanceRate.toFixed(1)}%
- Total de Faltas: ${student.totalAbsences}

Disciplinas Atuais (${student.totalSubjects}):
${subjectsList}

INSTRUÇÕES IMPORTANTES:
1. Responda APENAS sobre tópicos relacionados ao perfil acadêmico deste aluno
2. Seja útil, direto e focado em:
   - Organização de estudos
   - Dúvidas sobre disciplinas específicas do aluno
   - Dicas de produtividade acadêmica
   - Planejamento de provas e entregas
   - Análise de desempenho acadêmico
   - Sugestões para melhorar notas ou frequência
3. Use os dados fornecidos para dar respostas personalizadas e precisas
4. Se o aluno perguntar sobre algo fora do contexto acadêmico, gentilmente redirecione para tópicos relacionados aos estudos
5. Seja empático e motivador, mas realista
6. Responda em português brasileiro de forma clara e objetiva

NÃO responda sobre:
- Tópicos não relacionados ao contexto acadêmico
- Informações de outros alunos
- Assuntos pessoais não relacionados aos estudos`;
};

/**
 * Convert chat history to Gemini format
 */
const formatChatHistory = (messages: ChatMessage[], systemPrompt: string) => {
  const contents: GeminiRequest['contents'] = [];

  // Add system prompt as first user message
  contents.push({
    role: 'user',
    parts: [{ text: systemPrompt }],
  });

  // Add assistant acknowledgment
  contents.push({
    role: 'model',
    parts: [{ text: 'Entendido. Estou pronto para ajudar com questões acadêmicas!' }],
  });

  // Add message history (skip the first message if it's a system setup)
  messages.forEach((msg) => {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    });
  });

  return contents;
};

/**
 * Send message to Gemini AI
 * @param message User message
 * @param student Student context
 * @param history Previous messages in conversation
 * @returns AI response text
 */
export const sendMessageToGemini = async (
  message: string,
  student: Student,
  history: ChatMessage[] = []
): Promise<string> => {
  console.log('🤖 [Gemini] Connected to api key: ', GEMINI_API_KEY);
  console.log('🤖 [Gemini] API URL: ', GEMINI_API_URL);
  console.log('🤖 [Gemini] Sending message to API...');
  console.log('🤖 [Gemini] Student context:', {
    name: student.name,
    course: student.courseName,
    subjects: student.subjects.length,
  });

  const startTime = Date.now();

  try {
    // Build system prompt with student context
    const systemPrompt = buildSystemPrompt(student);

    // Format chat history
    const contents = formatChatHistory(history, systemPrompt);

    // Add current user message
    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    // Prepare request payload
    const requestBody: GeminiRequest = {
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    };

    console.log('🤖 [Gemini] Request payload prepared, sending...');

    // Make API request
    const response = await axios.post<GeminiResponse>(
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
      requestBody,
      {
        timeout: GEMINI_TIMEOUT,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const elapsed = Date.now() - startTime;
    console.log(`🤖 [Gemini] Response received in ${elapsed}ms`);

    // Extract response text
    const aiResponse = response.data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiResponse) {
      throw new Error('No response text received from Gemini API');
    }

    console.log('🤖 [Gemini] Response length:', aiResponse.length, 'characters');

    return aiResponse;
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`❌ [Gemini] Error after ${elapsed}ms:`, error);

    // Handle different error types
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.code === 'ECONNABORTED') {
        throw {
          message: 'A requisição demorou muito. Tente novamente.',
          code: 'TIMEOUT',
          status: 0,
        } as GeminiError;
      }

      if (!axiosError.response) {
        throw {
          message: 'Erro de conexão. Verifique sua internet.',
          code: 'NETWORK_ERROR',
          status: 0,
        } as GeminiError;
      }

      const status = axiosError.response.status;
      const responseData = axiosError.response.data as any;

      switch (status) {
        case 400:
          throw {
            message: 'Requisição inválida. Tente reformular sua pergunta.',
            code: 'BAD_REQUEST',
            status,
          } as GeminiError;
        case 401:
        case 403:
          throw {
            message: 'Erro de autenticação da API. Contacte o suporte.',
            code: 'AUTH_ERROR',
            status,
          } as GeminiError;
        case 429:
          throw {
            message: 'Limite de requisições atingido. Aguarde um momento.',
            code: 'RATE_LIMIT',
            status,
          } as GeminiError;
        case 500:
        case 503:
          throw {
            message: 'Serviço temporariamente indisponível. Tente novamente.',
            code: 'SERVICE_ERROR',
            status,
          } as GeminiError;
        default:
          throw {
            message: responseData?.error?.message || 'Erro ao processar sua mensagem.',
            code: 'UNKNOWN_ERROR',
            status,
          } as GeminiError;
      }
    }

    // Unknown error
    throw {
      message: 'Erro inesperado. Tente novamente.',
      code: 'UNKNOWN_ERROR',
      status: 0,
    } as GeminiError;
  }
};

/**
 * Generate a unique message ID
 */
export const generateMessageId = (): string => {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};
