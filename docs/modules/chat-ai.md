# Módulo — Chat com IA (Gemini)

**Escopo:** Frontend
**Arquivos primários:** [`lib/gemini.ts`](../../frontend/lib/gemini.ts), [`app/(app)/chat.tsx`](../../frontend/app/(app)/chat.tsx)

## Resumo

Chat streaming com Google Gemini chamado **direto do cliente** (sem proxy backend). System prompt é montado a cada mensagem usando dados ao vivo do `Student` (média, faltas, disciplinas). Histórico é persistido em `AsyncStorage` sob a chave `@chat_messages`. SDK oficial `@google/genai`.

## Pontos de entrada

- [`sendMessageToGeminiStream` em gemini.ts:87](../../frontend/lib/gemini.ts#L87) — async generator. `yield`s chunks de texto à medida que chegam.
- [`buildSystemPrompt` em gemini.ts:20](../../frontend/lib/gemini.ts#L20) — interpola dados do `Student` no prompt-base.
- [`generateMessageId` em gemini.ts:149](../../frontend/lib/gemini.ts#L149) — `msg_<timestamp>_<random>`.
- [`ChatScreen` em chat.tsx:23](../../frontend/app/(app)/chat.tsx#L23) — única consumidora.

## Pipeline

```
chat.tsx                                            gemini.ts
  handleSendMessage(text)
    push userMessage (newest-first)                ─ chat.tsx:80
    push assistantMessage vazia                    ─ chat.tsx:90
    stream = sendMessageToGeminiStream(...)        ─ chat.tsx:101
       ├─ ai = new GoogleGenAI({ apiKey })         ─ gemini.ts:96
       ├─ contents = [system, ack, ...history, msg]
       └─ ai.models.generateContentStream(...)     ─ gemini.ts:111
    for await chunk → update assistantMessage      ─ chat.tsx:104-110
```

## System prompt (resumo)

[`buildSystemPrompt`](../../frontend/lib/gemini.ts#L20-L54) injeta nome, curso, progresso, média, frequência, faltas e a lista de disciplinas (com professor). Restringe respostas a tópicos acadêmicos e instrui a "redirecionar gentilmente" off-topic. Modelo padrão: `gemini-2.5-flash-lite` (override via `EXPO_PUBLIC_GEMINI_MODEL`, ver [`gemini.ts:85`](../../frontend/lib/gemini.ts#L85)).

## Invariantes e decisões

- **API key vaza no bundle.** `EXPO_PUBLIC_GEMINI_API_KEY` é inlined pelo Expo. Decisão consciente para escopo acadêmico.
- **Histórico persistido em AsyncStorage** sob `@chat_messages` ([`chat.tsx:48`](../../frontend/app/(app)/chat.tsx#L48), salva em [`chat.tsx:60-66`](../../frontend/app/(app)/chat.tsx#L60-L66)).
- **Lista invertida.** `messages` armazena newest-first ([`chat.tsx:80`](../../frontend/app/(app)/chat.tsx#L80)) e `FlatList` usa `inverted={true}` ([`chat.tsx:300`](../../frontend/app/(app)/chat.tsx#L300)). Modificar a ordem em um lugar exige modificar nos dois.
- **`FlatList`, não `FlashList`.** Histórico de chat é pequeno na prática. Não converter sem motivo.
- **Retry com backoff exponencial em 429/5xx**, máx 3 tentativas ([`gemini.ts:107-144`](../../frontend/lib/gemini.ts#L107-L144)). Outros erros propagam direto como `GeminiError`.
- **Sem cancel do stream em unmount.** Se o usuário sair da tela durante uma resposta, o generator continua iterando e tenta `setState` em componente desmontado (log do React, não crash).

## Dependências externas

- `@google/genai` — SDK oficial Gemini (não confundir com `@google/generative-ai`, descontinuado).
- `react-native-markdown-display` — render do conteúdo das mensagens ([`chat.tsx:188`](../../frontend/app/(app)/chat.tsx#L188)).
- `@react-native-async-storage/async-storage` — persistência.

## Pegadinhas conhecidas

- **System prompt vai dentro de `role: 'user'`**, seguido de um `role: 'model'` com mensagem fixa "Entendido..." ([`gemini.ts:60-69`](../../frontend/lib/gemini.ts#L60-L69)). O SDK não tem `systemInstruction` em uso — workaround manual. Funciona, mas conta como tokens de input toda chamada.
- **Ordem do histórico no payload.** `formatChatHistory` itera `messages` na ordem em que recebe. `chat.tsx` passa `messages` newest-first, mas o array passado é a versão **anterior** ao novo userMessage ([`chat.tsx:101`](../../frontend/app/(app)/chat.tsx#L101)). Pode confundir o modelo se a ordem cronológica importar — verificar ao tunar.
- **`maxOutputTokens: 1024`** ([`gemini.ts:116`](../../frontend/lib/gemini.ts#L116)) corta respostas longas no meio. Subir se necessário.
- **Sem rate limit no cliente.** Usuário pode mandar 100 mensagens/min — o backoff só age após a Gemini retornar 429.

## Não coberto

- Render de Markdown e tema do chat → [`app/(app)/chat.tsx`](../../frontend/app/(app)/chat.tsx) direto.
- Tipo `ChatMessage` → [`types/student.ts`](../../frontend/types/student.ts) (re-exportado em `gemini.ts`).

---
**Verificado contra:** `0c757b1` em 2026-05-18
**Arquivos cobertos:** frontend/lib/gemini.ts, frontend/app/(app)/chat.tsx
