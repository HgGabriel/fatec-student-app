import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResponsePanel } from '@/components/ResponsePanel';
import { DebugConsole } from '@/components/DebugConsole';

interface Thread {
  userId: string;
  userName: string;
  userEmail: string;
  subjectId: string;
  subjectName: string;
  lastMessage: string;
  lastMessageTime: string | null;
  unreadCount: number;
}

interface MessageUser {
  id: string;
  nome: string;
  email: string;
}

interface MessageSubject {
  id: string;
  nome: string;
}

interface Message {
  id: string;
  sender: MessageUser;
  recipient: MessageUser;
  subject: MessageSubject;
  content: string;
  readAt: string | null;
  createdAt: string;
}

interface StudentRecord {
  _id: string;
  nome: string;
  email: string;
  ra?: string;
  role: string;
}

interface SubjectRecord {
  _id: string;
  nome: string;
  codigo: string;
}

export function Messages() {
  const { userInfo, isAuthenticated } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Roster lists for initiating new conversations
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);

  // Form states
  const [messageText, setMessageText] = useState('');
  const [newChatStudentId, setNewChatStudentId] = useState('');
  const [newChatSubjectId, setNewChatSubjectId] = useState('');
  const [newChatMessageText, setNewChatMessageText] = useState('');

  // UI Flow states
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState<string | null>(null);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load threads on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchThreads();
    }
  }, [isAuthenticated]);

  // If a thread is selected, fetch its messages
  useEffect(() => {
    if (selectedThread) {
      fetchMessages(selectedThread.userId, selectedThread.subjectId);
    } else {
      setMessages([]);
    }
  }, [selectedThread]);

  async function fetchThreads() {
    setLoadingThreads(true);
    setError(null);
    console.log('[API] Buscando threads de conversa...');
    try {
      const res = (await apiFetch('/messages/threads', 'GET', undefined, true)) as any;
      const list = res?.threads ?? (Array.isArray(res) ? res : []);
      setThreads(list);
      setData(res);
      console.log(`[API] ${list.length} threads carregadas.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingThreads(false);
    }
  }

  async function fetchMessages(userId: string, subjectId: string) {
    setLoadingMessages(true);
    setError(null);
    console.log(`[API] Buscando mensagens com usuário ${userId} na disciplina ${subjectId}...`);
    try {
      const res = (await apiFetch(`/messages?withUser=${userId}&subject=${subjectId}`, 'GET', undefined, true)) as any;
      const list = res?.thread ?? (Array.isArray(res) ? res : []);
      setMessages(list);
      setData(res);
      console.log(`[API] ${list.length} mensagens carregadas.`);

      // Mark unread messages in this thread as read
      const currentUserId = userInfo?.id as string;
      const unreadMessages = list.filter(
        (m: Message) => m.recipient.id === currentUserId && !m.readAt
      );

      if (unreadMessages.length > 0) {
        console.log(`[API] Marcando ${unreadMessages.length} mensagens como lidas...`);
        for (const m of unreadMessages) {
          await apiFetch(`/messages/${m.id}/read`, 'PATCH', undefined, true).catch((err) => {
            console.error('[API] Falha ao marcar mensagem como lida:', err);
          });
        }
        // Refresh threads list after marking as read to update counts
        fetchThreads();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingMessages(false);
    }
  }

  async function handleSendMessage(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!selectedThread || !messageText.trim() || sendingMessage) return;

    setSendingMessage(true);
    setError(null);
    const textToSend = messageText.trim();
    setMessageText('');
    console.log(`[API] Enviando mensagem para ${selectedThread.userName}...`);

    try {
      const res = await apiFetch('/messages', 'POST', {
        recipient: selectedThread.userId,
        subject: selectedThread.subjectId,
        content: textToSend
      }, true);
      setData(res);
      console.log('[API] Mensagem enviada com sucesso.');
      
      // Reload the message list
      await fetchMessages(selectedThread.userId, selectedThread.subjectId);
      // Reload threads to update lastMessage
      await fetchThreads();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMessageText(textToSend); // restore typed text on error
    } finally {
      setSendingMessage(false);
    }
  }

  // Load students and subjects for new conversation
  async function handleOpenNewChat() {
    setIsNewChatOpen(true);
    setLoadingRoster(true);
    console.log('[API] Buscando lista de alunos e disciplinas...');
    try {
      const [subjectsRes, studentsRes] = await Promise.all([
        apiFetch('/subjects', 'GET', undefined, true),
        // Admin vê todos os alunos; professor, só os das disciplinas que leciona
        apiFetch(
          userInfo?.role === 'admin' ? '/student/all?role=aluno&limit=100' : '/professors/me/students',
          'GET',
          undefined,
          true,
        )
      ]) as any[];

      const subList = subjectsRes?.data ?? (Array.isArray(subjectsRes) ? subjectsRes : []);
      const stuList = studentsRes?.data ?? (Array.isArray(studentsRes) ? studentsRes : []);
      
      setSubjects(subList);
      setStudents(stuList);
      console.log(`[API] Roster carregado: ${stuList.length} alunos, ${subList.length} disciplinas.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingRoster(false);
    }
  }

  async function handleStartNewChat(e: FormEvent) {
    e.preventDefault();
    if (!newChatStudentId || !newChatSubjectId || !newChatMessageText.trim() || sendingMessage) {
      return alert('Todos os campos do novo chat são obrigatórios.');
    }

    setSendingMessage(true);
    setError(null);
    console.log('[API] Iniciando nova conversa...');
    try {
      const res = (await apiFetch('/messages', 'POST', {
        recipient: newChatStudentId,
        subject: newChatSubjectId,
        content: newChatMessageText.trim()
      }, true)) as any;

      setData(res);
      setIsNewChatOpen(false);
      setNewChatMessageText('');
      
      // Find or create thread info for selection
      const studentObj = students.find((s) => s._id === newChatStudentId);
      const subjectObj = subjects.find((s) => s._id === newChatSubjectId);

      const targetThread: Thread = {
        userId: newChatStudentId,
        userName: studentObj?.nome ?? 'Aluno',
        userEmail: studentObj?.email ?? '',
        subjectId: newChatSubjectId,
        subjectName: subjectObj?.nome ?? 'Disciplina',
        lastMessage: newChatMessageText.trim(),
        lastMessageTime: new Date().toISOString(),
        unreadCount: 0
      };

      // Refresh threads and set selection
      await fetchThreads();
      setSelectedThread(targetThread);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSendingMessage(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }

  if (!isAuthenticated) {
    return (
      <Card className="max-w-md mx-auto mt-8">
        <CardHeader>
          <CardTitle>Autenticação Requerida</CardTitle>
          <CardDescription>
            É necessário fazer login para visualizar ou enviar mensagens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Acesse a aba <strong>Login</strong> e faça a autenticação como Aluno ou Professor para testar o fluxo de mensagens.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Mensagens Acadêmicas</h2>
          <p className="text-xs text-muted-foreground">
            Canal de comunicação direta 1:1 entre alunos e professores por disciplina.
          </p>
        </div>
        <Badge variant="outline" className="border-green-500 text-green-600 bg-green-50">
          Requer JWT
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Coluna 1: Lista de Conversas (Threads) */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="h-[600px] flex flex-col">
            <CardHeader className="py-4 px-4 border-b flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-semibold">Conversas</CardTitle>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={fetchThreads}
                  disabled={loadingThreads}
                >
                  {loadingThreads ? '...' : 'Atualizar'}
                </Button>
                <Button
                  size="sm"
                  className="h-7 px-2"
                  onClick={handleOpenNewChat}
                  disabled={isNewChatOpen}
                >
                  Nova
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0 flex-1 overflow-y-auto">
              {isNewChatOpen ? (
                <form onSubmit={handleStartNewChat} className="p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nova Conversa</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-5 text-xs px-1 text-destructive"
                      onClick={() => setIsNewChatOpen(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                  
                  {loadingRoster ? (
                    <div className="text-center py-6 text-xs text-muted-foreground">Carregando lista de alunos...</div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <Label className="text-[10px]">Aluno Destinatário</Label>
                        <Select value={newChatStudentId} onValueChange={setNewChatStudentId}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Selecione um aluno" />
                          </SelectTrigger>
                          <SelectContent>
                            {students.map((s) => (
                              <SelectItem key={s._id} value={s._id} className="text-xs">
                                {s.nome} ({s.ra ?? 'Sem RA'})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[10px]">Disciplina Contexto</Label>
                        <Select value={newChatSubjectId} onValueChange={setNewChatSubjectId}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Selecione a disciplina" />
                          </SelectTrigger>
                          <SelectContent>
                            {subjects.map((sub) => (
                              <SelectItem key={sub._id} value={sub._id} className="text-xs">
                                {sub.nome} ({sub.codigo})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[10px]">Mensagem Inicial</Label>
                        <Textarea
                          placeholder="Digite o texto de abertura..."
                          className="h-16 text-xs resize-none"
                          value={newChatMessageText}
                          onChange={(e) => setNewChatMessageText(e.target.value)}
                        />
                      </div>

                      <Button
                        type="submit"
                        size="sm"
                        className="w-full text-xs h-8"
                        disabled={sendingMessage || !newChatStudentId || !newChatSubjectId}
                      >
                        {sendingMessage ? 'Enviando...' : 'Iniciar Conversa'}
                      </Button>
                    </>
                  )}
                </form>
              ) : threads.length > 0 ? (
                <div className="divide-y">
                  {threads.map((t) => {
                    const isSelected =
                      selectedThread?.userId === t.userId &&
                      selectedThread?.subjectId === t.subjectId;
                    return (
                      <button
                        key={`${t.userId}_${t.subjectId}`}
                        onClick={() => setSelectedThread(t)}
                        className={[
                          'w-full text-left p-3 transition-colors flex flex-col gap-1',
                          isSelected
                            ? 'bg-primary/10 hover:bg-primary/15 border-l-4 border-primary'
                            : 'hover:bg-muted/50 border-l-4 border-transparent'
                        ].filter(Boolean).join(' ')}
                      >
                        <div className="flex justify-between items-start w-full">
                          <span className="font-semibold text-xs truncate max-w-[150px]">{t.userName}</span>
                          {t.unreadCount > 0 && (
                            <Badge variant="destructive" className="text-[9px] py-0 h-4 min-w-4 justify-center">
                              {t.unreadCount}
                            </Badge>
                          )}
                        </div>
                        <div className="text-[10px] text-primary font-medium tracking-tight truncate">
                          {t.subjectName}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate w-full">
                          {t.lastMessage || '(sem mensagens)'}
                        </div>
                        {t.lastMessageTime && (
                          <div className="text-[9px] text-muted-foreground/80 self-end">
                            {new Date(t.lastMessageTime).toLocaleString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: '2-digit',
                              month: '2-digit'
                            })}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-center px-4">
                  <p className="text-xs text-muted-foreground">Nenhuma conversa encontrada.</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Use o botão &quot;Nova&quot; para mandar uma mensagem a um aluno.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Coluna 2: Chat Detail */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="h-[600px] flex flex-col">
            {selectedThread ? (
              <>
                <CardHeader className="py-3 px-4 border-b">
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="text-sm font-bold">{selectedThread.userName}</CardTitle>
                      <CardDescription className="text-[10px] mt-0.5">
                        {selectedThread.userEmail} &bull; Disciplina: <strong>{selectedThread.subjectName}</strong>
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-muted-foreground"
                      onClick={() => setSelectedThread(null)}
                    >
                      Fechar Chat
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/10">
                  {loadingMessages ? (
                    <div className="flex flex-col items-center justify-center h-full space-y-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                      <p className="text-xs text-muted-foreground">Buscando mensagens...</p>
                    </div>
                  ) : messages.length > 0 ? (
                    messages.map((m) => {
                      const isMe = m.sender.id === userInfo?.id;
                      return (
                        <div
                          key={m.id}
                          className={[
                            'flex flex-col max-w-[80%] rounded-lg p-3 text-xs shadow-sm relative',
                            isMe
                              ? 'bg-primary text-primary-foreground ml-auto rounded-tr-none'
                              : 'bg-card text-foreground mr-auto rounded-tl-none border border-muted'
                          ].join(' ')}
                        >
                          <div className="font-semibold text-[10px] opacity-75 mb-0.5">
                            {isMe ? 'Você' : m.sender.nome}
                          </div>
                          <div className="break-words whitespace-pre-wrap">{m.content}</div>
                          <div className="flex items-center justify-end gap-1.5 mt-1.5 text-[9px] opacity-70">
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            {isMe && (
                              <span>
                                {m.readAt ? (
                                  <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none text-[8px] py-0 h-3">
                                    Lida
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[8px] py-0 h-3">
                                    Enviada
                                  </Badge>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-xs text-muted-foreground">
                      Sem mensagens no histórico deste contexto.
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </CardContent>

                <CardFooter className="py-2.5 px-4 border-t">
                  <form onSubmit={handleSendMessage} className="flex gap-2 w-full items-end">
                    <Textarea
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Escreva sua mensagem... (Enter para enviar, Shift+Enter para quebrar linha)"
                      className="min-h-9 h-9 max-h-24 resize-y text-xs py-2"
                      disabled={sendingMessage}
                    />
                    <Button type="submit" size="sm" className="h-9 px-4 shrink-0" disabled={sendingMessage || !messageText.trim()}>
                      {sendingMessage ? '...' : 'Enviar'}
                    </Button>
                  </form>
                </CardFooter>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-2">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                  ✉
                </div>
                <h3 className="font-semibold text-sm">Visualizador de Mensagens</h3>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Selecione uma conversa ao lado para ver o histórico e trocar mensagens em tempo real com alunos da Fatec.
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>

      <ResponsePanel data={data} error={error} loading={loadingThreads || loadingMessages || sendingMessage} />
      <DebugConsole />
    </div>
  );
}
