import { Student } from '@/types/student';
import { GoogleGenAI } from '@google/genai';

// Gemini API Configuration
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface GeminiError {
  message: string;
  code?: string;
  status?: number;
}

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

const formatChatHistory = (messages: ChatMessage[], systemPrompt: string) => {
  const contents: any[] = [];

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

  // Add message history
  messages.forEach((msg) => {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    });
  });

  return contents;
};

/**
 * Send message to Gemini AI and stream response
 */
const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-2.5-flash-lite';

export const sendMessageToGeminiStream = async function* (
  message: string,
  student: Student,
  history: ChatMessage[] = []
): AsyncGenerator<string, void, unknown> {
  if (!GEMINI_API_KEY) {
    throw { message: 'A chave da API do Gemini não está configurada.', code: 'NO_API_KEY', status: 0 } as GeminiError;
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const systemPrompt = buildSystemPrompt(student);
  const contents = formatChatHistory(history, systemPrompt);

  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  console.log(`🤖 [Gemini] Iniciando stream com o modelo ${GEMINI_MODEL}...`);

  const maxRetries = 3;
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      const responseStream = await ai.models.generateContentStream({
        model: GEMINI_MODEL,
        contents,
        config: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }
      // Successful completion, exit loop
      return;
    } catch (error: any) {
      attempt++;
      const status = error?.status ?? error?.code ?? null;
      // If rate limited (429) or service unavailable (5xx), apply backoff
      if (status === 429 || (status >= 500 && status < 600)) {
        const delay = (error?.retryDelay ? Number(error.retryDelay.replace('s', '')) : Math.pow(2, attempt)) * 1000;
        console.warn(`❌ [Gemini] Rate limit ou erro de serviço (status ${status}). Tentando novamente em ${delay / 1000}s (tentativa ${attempt}/${maxRetries})`);
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }
      console.error(`❌ [Gemini] Erro inesperado ao gerar conteúdo:`, error);
      throw {
        message: 'Erro ao processar sua mensagem: ' + (error?.message || 'Erro desconhecido'),
        code: 'API_ERROR',
        status: status ?? 0,
      } as GeminiError;
    }
  }
  // Exceeded retries
  throw { message: 'Limite de tentativas excedido ao chamar Gemini.', code: 'RETRY_EXCEEDED', status: 429 } as GeminiError;
};

export const generateMessageId = (): string => {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

