/**
 * Modo demonstração da versão web.
 *
 * Com EXPO_PUBLIC_DEMO_MODE=true o app roda sem back-end e sem login: as chamadas
 * da API são respondidas aqui, com um aluno de exemplo, e a IA Fatec responde a
 * perguntas prontas com textos fixos. Nenhum dado real é usado.
 */
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { Activity, Conversation, Message, Student } from '@/types/student';
import type { StudyPlan } from '@/types/studyPlan';

export const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === 'true';
export const DEMO_USER_ID = 'demo-aluno';

const day = 24 * 60 * 60 * 1000;
const inDays = (n: number, hour = 19) => {
  const d = new Date(Date.now() + n * day);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const subjects = [
  { name: 'Desenvolvimento Web III', code: 'DWE003', professor: 'Marina Costa', grades: { P1: 8.5, P2: 7.0, T: 9.0, P3: null }, absences: 4 },
  { name: 'Banco de Dados Não Relacional', code: 'BDN001', professor: 'Rafael Lima', grades: { P1: 6.0, P2: null, T: 7.5, P3: null }, absences: 6 },
  { name: 'Programação para Dispositivos Móveis I', code: 'PDM001', professor: 'Juliana Ramos', grades: { P1: 9.0, P2: 8.5, T: 9.5, P3: null }, absences: 2 },
  { name: 'Estatística Aplicada', code: 'EST001', professor: 'Sérgio Alves', grades: { P1: 4.5, P2: null, T: 6.0, P3: null }, absences: 9 },
  { name: 'Interação Humano-Computador', code: 'IHC001', professor: 'Beatriz Nunes', grades: { P1: 7.5, P2: 8.0, T: 8.5, P3: null }, absences: 3 },
  { name: 'Inglês IV', code: 'ING004', professor: 'Laura Mendes', grades: { P1: 8.0, P2: 7.5, T: null, P3: null }, absences: 5 },
];

const student: Student = {
  name: 'Ana Souza',
  email: 'ana.souza@exemplo.com',
  ra: '0000000000000',
  profilePhoto: '',
  courseProgress: 67,
  courseName: 'Desenvolvimento de Software Multiplataforma',
  averageGrade: 7.6,
  attendanceRate: 88,
  totalAbsences: subjects.reduce((s, x) => s + x.absences, 0),
  totalSubjects: subjects.length,
  subjects: subjects.map((s) => ({
    subject: { name: s.name, code: s.code },
    grades: s.grades,
    attendance: { totalClasses: 40, absences: s.absences },
    professor: s.professor,
    status: 'ativo',
    dataMatricula: inDays(-110),
    dataConclusao: null,
  })),
};

let activities: Activity[] = [
  { id: 'a1', title: 'P2 de Banco de Dados', subject: 'Banco de Dados Não Relacional', date: inDays(3), type: 'exam', status: 'scheduled' },
  { id: 'a2', title: 'Entrega do projeto React', subject: 'Desenvolvimento Web III', date: inDays(5, 23), type: 'assignment', status: 'scheduled' },
  { id: 'a3', title: 'P2 de Estatística', subject: 'Estatística Aplicada', date: inDays(8), type: 'exam', status: 'scheduled' },
  { id: 'a4', title: 'Apresentação do protótipo', subject: 'Interação Humano-Computador', date: inDays(12), type: 'presentation', status: 'scheduled' },
  { id: 'a5', title: 'Lista de exercícios 3', subject: 'Estatística Aplicada', date: inDays(-4, 23), type: 'assignment', status: 'completed', grade: 7.0 },
];

const plans: StudyPlan[] = [
  {
    _id: 'plano-est',
    student: DEMO_USER_ID,
    subject: { _id: 'sub-est', nome: 'Estatística Aplicada', codigo: 'EST001', cargaHoraria: 80 },
    status: 'CRITICO',
    diagnostico:
      'Média parcial de 5,3 e 9 faltas de 10 permitidas. A P2 decide a matéria, e mais uma falta passa do limite.',
    topicos: ['Distribuição normal', 'Intervalo de confiança', 'Teste de hipóteses'],
    acoes: [
      { descricao: 'Refazer a lista de exercícios 3 sem consultar a resolução', prazoDias: 2 },
      { descricao: 'Revisar intervalo de confiança com os exemplos da aula', prazoDias: 4 },
      { descricao: 'Não faltar a nenhuma aula até a P2', prazoDias: 8 },
    ],
    cargaHoraria: 6,
    snapshot: { media: 5.3, frequencia: 77.5, faltas: 9, aulasTotais: 40 },
    geradoPor: 'IA Fatec',
    modeloIA: 'demonstração',
    lidoEm: null,
    createdAt: inDays(-1, 10),
    updatedAt: inDays(-1, 10),
  },
];

const people = {
  marina: { id: 'prof-marina', nome: 'Marina Costa', email: 'marina.costa@exemplo.com' },
  sergio: { id: 'prof-sergio', nome: 'Sérgio Alves', email: 'sergio.alves@exemplo.com' },
  me: { id: DEMO_USER_ID, nome: student.name, email: student.email },
};

let messages: Message[] = [
  {
    id: 'm1', sender: people.marina, recipient: people.me, subject: { id: 'sub-dwe', nome: 'Desenvolvimento Web III' },
    content: 'Oi, Ana. O projeto pode ser entregue até sexta às 23h59 pelo repositório.', readAt: null, createdAt: inDays(-1, 14),
  },
  {
    id: 'm2', sender: people.me, recipient: people.sergio, subject: { id: 'sub-est', nome: 'Estatística Aplicada' },
    content: 'Professor, a P2 vai cobrar teste de hipóteses?', readAt: inDays(-2, 9), createdAt: inDays(-2, 8),
  },
  {
    id: 'm3', sender: people.sergio, recipient: people.me, subject: { id: 'sub-est', nome: 'Estatística Aplicada' },
    content: 'Vai sim. Revise os exercícios da aula 9, eles são a base da prova.', readAt: null, createdAt: inDays(-2, 11),
  },
];

function conversations(): Conversation[] {
  const byKey = new Map<string, Message[]>();
  for (const m of messages) {
    const other = m.sender.id === DEMO_USER_ID ? m.recipient : m.sender;
    const key = `${other.id}|${m.subject.id}`;
    byKey.set(key, [...(byKey.get(key) ?? []), m]);
  }
  return [...byKey.values()].map((thread) => {
    const last = thread[thread.length - 1];
    const other = last.sender.id === DEMO_USER_ID ? last.recipient : last.sender;
    return {
      userId: other.id,
      userName: other.nome,
      userEmail: other.email,
      subjectId: last.subject.id,
      subjectName: last.subject.nome,
      lastMessage: last.content,
      lastMessageTime: last.createdAt,
      unreadCount: thread.filter((m) => m.recipient.id === DEMO_USER_ID && !m.readAt).length,
    };
  });
}

function respond(config: InternalAxiosRequestConfig, data: unknown, status = 200): AxiosResponse {
  return { data, status, statusText: status === 200 ? 'OK' : 'Not Found', headers: {}, config, request: {} };
}

/** Responde às rotas da API com os dados de exemplo, no mesmo formato do back-end. */
export const demoAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 250));
  const method = (config.method ?? 'get').toLowerCase();
  const url = (config.url ?? '').replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data ?? {};
  const params = config.params ?? {};

  if (url === '/api/auth/login') return respond(config, { token: 'demo', user: { id: DEMO_USER_ID, name: student.name, email: student.email } });
  if (url === '/api/student') return respond(config, student);

  if (url === '/api/activities' && method === 'get') return respond(config, activities);
  if (url === '/api/activities' && method === 'post') {
    const created: Activity = { id: `a${Date.now()}`, status: 'scheduled', ...body };
    activities = [...activities, created];
    return respond(config, created);
  }
  const activity = url.match(/^\/api\/activities\/(.+)$/);
  if (activity && method === 'put') {
    activities = activities.map((a) => (a.id === activity[1] ? { ...a, ...body } : a));
    return respond(config, activities.find((a) => a.id === activity[1]));
  }
  if (activity && method === 'delete') {
    activities = activities.filter((a) => a.id !== activity[1]);
    return respond(config, {});
  }

  if (url === '/api/study-plans' && method === 'get') return respond(config, plans);
  const plan = url.match(/^\/api\/study-plans\/(.+)$/);
  if (plan) return respond(config, plans.find((p) => p._id === plan[1]) ?? plans[0]);

  if (url === '/api/messages/conversations') return respond(config, { conversations: conversations() });
  if (url === '/api/messages' && method === 'get') {
    const thread = messages.filter(
      (m) => m.subject.id === params.subject && (m.sender.id === params.withUser || m.recipient.id === params.withUser)
    );
    return respond(config, { thread });
  }
  if (url === '/api/messages' && method === 'post') {
    const other = Object.values(people).find((p) => p.id === body.recipient) ?? people.marina;
    const subject = messages.find((m) => m.subject.id === body.subject)?.subject ?? { id: body.subject, nome: '' };
    const sent: Message = { id: `m${Date.now()}`, sender: people.me, recipient: other, subject, content: body.content, readAt: null, createdAt: new Date().toISOString() };
    messages = [...messages, sent];
    return respond(config, { data: sent });
  }
  const read = url.match(/^\/api\/messages\/(.+)\/read$/);
  if (read) {
    const readAt = new Date().toISOString();
    messages = messages.map((m) => (m.id === read[1] ? { ...m, readAt } : m));
    return respond(config, { data: { readAt } });
  }

  if (url.startsWith('/api/notifications/register')) return respond(config, { token: { id: 'demo' } });
  return respond(config, { message: 'Indisponível na demonstração' }, 404);
};

/** Perguntas prontas da IA Fatec na demonstração, com as respostas fixas. */
export const DEMO_QUESTIONS: { question: string; answer: string }[] = [
  {
    question: 'Quantas faltas posso ter?',
    answer:
      'Cada matéria tem 40 aulas, e você precisa de 75% de presença, então o limite é de **10 faltas** por matéria.\n\n' +
      '- **Estatística Aplicada:** 9 faltas, só resta **1**. Essa é a que pede atenção.\n' +
      '- **Banco de Dados Não Relacional:** 6 faltas, restam 4.\n' +
      '- **Inglês IV:** 5 faltas, restam 5.\n' +
      '- As outras três estão com 4 faltas ou menos.',
  },
  {
    question: 'Como estou em Estatística?',
    answer:
      'Sua média parcial em **Estatística Aplicada** é **5,3** (P1 4,5 e trabalho 6,0), abaixo dos 6,0 para aprovar.\n\n' +
      'A **P2 é em 8 dias** e decide a matéria. Com 7,0 nela, sua média passa de 6,0. Quer que eu monte um plano de estudos?',
  },
  {
    question: 'Analise meu cronograma desta semana',
    answer:
      'Você tem duas entregas nos próximos dias:\n\n' +
      '1. **P2 de Banco de Dados**, em 3 dias.\n' +
      '2. **Projeto React** de Desenvolvimento Web III, em 5 dias, até as 23h.\n\n' +
      'Minha sugestão é revisar Banco de Dados primeiro e deixar o fim de semana para fechar o projeto.',
  },
  {
    question: 'Qual é minha melhor matéria?',
    answer:
      '**Programação para Dispositivos Móveis I**, com média **9,0** e só 2 faltas. ' +
      'Interação Humano-Computador vem logo depois, com 8,0.',
  },
];

export function demoAnswer(question: string): string {
  return (
    DEMO_QUESTIONS.find((q) => q.question === question)?.answer ??
    'Na demonstração eu respondo só às perguntas sugeridas. Escolha uma delas abaixo.'
  );
}
