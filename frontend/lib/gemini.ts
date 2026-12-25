import { Student } from '@/types/student';
import { GoogleGenAI, Type } from '@google/genai';
import { DEMO_MODE, demoAnswer } from './demo';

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

/**
 * Sentinela que a IA emite (em linha isolada) ao concluir a coleta de respostas
 * no modo "plano de estudos". O chat o detecta para disparar a geração estruturada.
 */
export const STUDY_PLAN_SENTINEL = '[[PLANO_PRONTO]]';

/**
 * Rascunho estruturado do plano, extraído da conversa pela IA.
 * `subjectCode` referencia uma das disciplinas matriculadas do aluno.
 */
export interface StudyPlanDraft {
  subjectCode: string;
  diagnostico: string;
  topicos: string[];
  acoes: { descricao: string; prazoDias: number }[];
  cargaHoraria: number;
}

const buildSubjectsListWithCode = (student: Student): string =>
  student.subjects
    .map((s) => `- ${s.subject.name} (código: ${s.subject.code})`)
    .join('\n');

/**
 * System prompt do MODO PLANO DE ESTUDOS: a IA conduz uma entrevista curta,
 * uma pergunta simples por vez, e ao final sinaliza com STUDY_PLAN_SENTINEL.
 */
const buildStudyPlanSystemPrompt = (student: Student): string => {
  return `Você é um assistente acadêmico montando um PLANO DE ESTUDOS personalizado para o aluno ${student.name}.

Disciplinas em que o aluno está matriculado:
${buildSubjectsListWithCode(student)}

SEU OBJETIVO: fazer uma entrevista CURTA e SIMPLES para entender a necessidade do aluno antes de montar o plano.

REGRAS DA ENTREVISTA:
1. Faça UMA pergunta por mensagem, curta e fácil de responder.
2. Cubra, nesta ordem, apenas o essencial:
   a) Qual disciplina (da lista acima) o aluno quer focar.
   b) Qual a principal dificuldade ou objetivo nessa disciplina.
   c) Quanto tempo por semana (em horas) ele consegue estudar.
   d) Se há alguma prova ou prazo próximo (e quando).
3. Seja acolhedor, direto e objetivo, em português brasileiro.
4. NÃO escreva o plano completo no chat — quem monta o plano final é o sistema.
5. Assim que tiver respostas suficientes para os 4 pontos, escreva UMA frase curta avisando que vai montar o plano (ex.: "Perfeito, já tenho o que preciso! Montando seu plano...") e finalize com a linha EXATA abaixo, sozinha na última linha, sem nada depois:
${STUDY_PLAN_SENTINEL}`;
};

export const getStudyPlanSystemPrompt = (student: Student): string =>
  buildStudyPlanSystemPrompt(student);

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
const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.1-flash-lite';

export const sendMessageToGeminiStream = async function* (
  message: string,
  student: Student,
  history: ChatMessage[] = [],
  systemPromptOverride?: string
): AsyncGenerator<string, void, unknown> {
  if (DEMO_MODE) {
    // Demonstração: resposta fixa, entregue aos poucos como se fosse digitada.
    const words = demoAnswer(message).split(/(?<= )/);
    await new Promise((r) => setTimeout(r, 600));
    for (let i = 0; i < words.length; i += 3) {
      await new Promise((r) => setTimeout(r, 45));
      yield words.slice(i, i + 3).join('');
    }
    return;
  }
  if (!GEMINI_API_KEY) {
    throw { message: 'A chave da API do Gemini não está configurada.', code: 'NO_API_KEY', status: 0 } as GeminiError;
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const systemPrompt = systemPromptOverride ?? buildSystemPrompt(student);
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

/**
 * A partir da conversa do modo plano de estudos, gera o rascunho estruturado
 * (JSON) do plano via Gemini com `responseSchema`. Chamada NÃO-streaming.
 *
 * `subjectCode` é restringido às disciplinas matriculadas do aluno.
 */
export const generateStudyPlanContent = async (
  student: Student,
  history: ChatMessage[]
): Promise<StudyPlanDraft> => {
  if (!GEMINI_API_KEY) {
    throw { message: 'A chave da API do Gemini não está configurada.', code: 'NO_API_KEY', status: 0 } as GeminiError;
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  const extractionPrompt = `Você vai transformar a conversa de entrevista abaixo em um PLANO DE ESTUDOS estruturado para o aluno ${student.name}.

Disciplinas matriculadas (use SEMPRE um destes códigos em "subjectCode"):
${buildSubjectsListWithCode(student)}

Regras:
- "subjectCode": o código da disciplina escolhida pelo aluno na conversa.
- "diagnostico": 1 parágrafo curto resumindo a situação e o foco do plano.
- "topicos": 3 a 6 tópicos de estudo objetivos.
- "acoes": 3 a 5 ações práticas, cada uma com "descricao" e "prazoDias" (número de dias, >= 1).
- "cargaHoraria": horas de estudo por semana recomendadas (número inteiro, >= 1), coerente com o tempo informado.
- Responda em português brasileiro. Use apenas as informações da conversa.`;

  const contents = formatChatHistory(history, extractionPrompt);
  contents.push({
    role: 'user',
    parts: [{ text: 'Gere agora o plano de estudos em JSON, seguindo o schema.' }],
  });

  const studyPlanSchema = {
    type: Type.OBJECT,
    properties: {
      subjectCode: { type: Type.STRING },
      diagnostico: { type: Type.STRING },
      topicos: { type: Type.ARRAY, items: { type: Type.STRING } },
      acoes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            descricao: { type: Type.STRING },
            prazoDias: { type: Type.NUMBER },
          },
          required: ['descricao', 'prazoDias'],
        },
      },
      cargaHoraria: { type: Type.NUMBER },
    },
    required: ['subjectCode', 'diagnostico', 'topicos', 'acoes', 'cargaHoraria'],
  };

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.4,
        responseMimeType: 'application/json',
        responseSchema: studyPlanSchema,
      },
    });

    const raw = response.text;
    if (!raw) {
      throw new Error('Resposta vazia do modelo');
    }

    const draft = JSON.parse(raw) as StudyPlanDraft;

    // Garante que o subjectCode é uma das disciplinas matriculadas
    const validCodes = student.subjects.map((s) => s.subject.code);
    if (!validCodes.includes(draft.subjectCode)) {
      throw new Error('Disciplina escolhida não corresponde às matrículas');
    }

    return draft;
  } catch (error: any) {
    console.error('❌ [Gemini] Erro ao gerar plano de estudos:', error);
    throw {
      message: 'Não consegui montar o plano de estudos. Tente novamente.',
      code: 'PLAN_GENERATION_ERROR',
      status: error?.status ?? 0,
    } as GeminiError;
  }
};

export const generateMessageId = (): string => {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

