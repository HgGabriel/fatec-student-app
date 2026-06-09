export interface Grade {
  P1: number | null;
  P2: number | null;
  T: number | null;
  P3: number | null;
}

export interface Attendance {
  totalClasses: number;
  absences: number;
}

export interface Subject {
  name: string;
  code: string;
}

export interface SubjectData {
  subject: Subject;
  grades: Grade;
  attendance: Attendance;
  professor: string;
  /** Situação atual da matrícula (espelha materiaMatriculadaSchema.status do backend) */
  status?: 'ativo' | 'concluído' | 'reprovado' | 'desistido';
  /** Data de início da matrícula (ISO string). Backend sempre envia null quando ausente — nunca omite o campo. */
  dataMatricula: string | null;
  /** Data de conclusão/encerramento da matrícula (ISO string). null quando matrícula ainda ativa. */
  dataConclusao: string | null;
}

export interface Student {
  name: string;
  email: string;
  ra: string;
  profilePhoto: string;
  courseProgress: number;
  courseName: string;
  averageGrade: number;
  attendanceRate: number;
  totalAbsences: number;
  totalSubjects: number;
  subjects: SubjectData[];
}

export interface Activity {
  id: string;
  title: string;
  subject: string;
  date: string;
  type: 'exam' | 'assignment' | 'presentation';
  /** Estado atual da atividade (espelha Activity.status do backend) */
  status?: 'scheduled' | 'completed' | 'missed' | 'cancelled';
  /** Nota de 0 a 10, presente apenas quando a atividade foi avaliada */
  grade?: number | null;
  /** Data-limite de entrega (ISO string); pode diferir de `date` */
  dueDate?: string;
  /** Data em que a atividade foi concluída (ISO string) */
  completedDate?: string;
}

// Chat types
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  /** Quando presente, a mensagem é um card de confirmação com botão "Ver plano". */
  studyPlanId?: string;
}

export interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
}

// Messaging types
export interface MessageUser {
  id: string;
  nome: string;
  email: string;
}

export interface MessageSubject {
  id: string;
  nome: string;
}

export interface Message {
  id: string;
  sender: MessageUser;
  recipient: MessageUser;
  subject: MessageSubject;
  content: string;
  readAt: string | null;
  createdAt: string;
}

/**
 * A conversation entry on the Mensagens screen. Pre-loaded for every enrolled
 * subject's professor; `lastMessageTime` is null when no message exists yet.
 */
export interface Conversation {
  userId: string;
  userName: string;
  userEmail: string;
  subjectId: string;
  subjectName: string;
  lastMessage: string;
  lastMessageTime: string | null;
  unreadCount: number;
}
