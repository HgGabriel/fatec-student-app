import { Grade, Attendance, SubjectData, Student } from '@/types/student';
import { colors } from '@/lib/colors';

/** Linha de aprovação por média (Fatec). */
export const PASSING_GRADE = 6.0;
/** Frequência mínima para não reprovar por falta (Fatec). */
export const MIN_ATTENDANCE = 75;
/** Margem acima dos limiares que ainda conta como "zona de atenção". */
const GRADE_WARNING_MARGIN = 0.5; // 6.0 → 6.5
const ATTENDANCE_WARNING_MARGIN = 5; // 75% → 80%

export type StatusLevel = 'ok' | 'warning' | 'danger';

export interface StatusStyle {
  level: StatusLevel;
  /** Cor hex para uso em SVG / props `color` de ícones. */
  colorHex: string;
  /** Classe Tailwind de cor de texto (token semântico/utilitário). */
  textClass: string;
  /** Classe Tailwind de fundo suave para badges. */
  bgClass: string;
}

const STATUS_STYLE: Record<StatusLevel, Omit<StatusStyle, 'level'>> = {
  ok: { colorHex: '#10b981', textClass: 'text-emerald-600', bgClass: 'bg-emerald-100' },
  warning: { colorHex: '#d97706', textClass: 'text-amber-600', bgClass: 'bg-amber-100' },
  danger: { colorHex: colors.light.destructive, textClass: 'text-red-600', bgClass: 'bg-red-100' },
};

const styleFor = (level: StatusLevel): StatusStyle => ({ level, ...STATUS_STYLE[level] });

/** Média das notas não-nulas de uma disciplina. 0 quando não há notas lançadas. */
export function subjectAverage(grades: Grade): number {
  const values = Object.values(grades).filter((g): g is number => g !== null);
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Percentual de presença. 0 quando ainda não há aulas registradas. */
export function attendancePercent(attendance: Attendance): number {
  const { totalClasses, absences } = attendance;
  if (totalClasses <= 0) return 0;
  return ((totalClasses - absences) / totalClasses) * 100;
}

/** Status de uma média isolada conforme a linha de aprovação. */
export function gradeStatus(average: number): StatusStyle {
  if (average <= 0) return styleFor('ok'); // sem notas: neutro, não alarmar
  if (average < PASSING_GRADE) return styleFor('danger');
  if (average < PASSING_GRADE + GRADE_WARNING_MARGIN) return styleFor('warning');
  return styleFor('ok');
}

export interface GradePresentation {
  label: string;
  textClass: string;
  bgClass: string;
}

/**
 * Situação textual de uma disciplina na ótica de notas. Prioriza o status da
 * matrícula (concluído/reprovado/trancado) e, na ausência dele, deriva da nota.
 *
 * Evita o veredito prematuro de "Aprovado" no meio do semestre: enquanto a
 * matrícula está ativa, uma média ≥ 6 é apresentada como "Acima da média"
 * (parcial), não como aprovação definitiva.
 */
export function gradePresentation(subject: SubjectData): GradePresentation {
  switch (subject.status) {
    case 'concluído':
      return { label: 'Concluído', textClass: 'text-emerald-700', bgClass: 'bg-emerald-100' };
    case 'reprovado':
      return { label: 'Reprovado', textClass: 'text-red-700', bgClass: 'bg-red-100' };
    case 'desistido':
      return { label: 'Trancado', textClass: 'text-muted-foreground', bgClass: 'bg-muted' };
  }

  const average = subjectAverage(subject.grades);
  const level = gradeStatus(average).level;

  if (level === 'danger')
    return { label: 'Em risco', textClass: 'text-red-700', bgClass: 'bg-red-100' };
  if (level === 'warning')
    return { label: 'Atenção', textClass: 'text-amber-700', bgClass: 'bg-amber-100' };
  if (average >= PASSING_GRADE)
    return { label: 'Acima da média', textClass: 'text-emerald-700', bgClass: 'bg-emerald-100' };
  return { label: 'Em progresso', textClass: 'text-muted-foreground', bgClass: 'bg-muted' };
}

/** Status de um percentual de frequência conforme o mínimo da Fatec. */
export function attendanceStatus(percent: number): StatusStyle {
  if (percent < MIN_ATTENDANCE) return styleFor('danger');
  if (percent < MIN_ATTENDANCE + ATTENDANCE_WARNING_MARGIN) return styleFor('warning');
  return styleFor('ok');
}

export interface AbsenceBudget {
  /** Faltas permitidas antes de reprovar por falta (25% das aulas). */
  maxAbsences: number;
  /** Quantas ainda restam (negativo = limite excedido). */
  remaining: number;
  /** Fração da margem já consumida, de 0 a 1 (para a barra de "Gestão de Faltas"). */
  usedRatio: number;
}

/**
 * Orçamento de faltas pela regra dos {MIN_ATTENDANCE}% da Fatec: o aluno pode
 * faltar até 25% das aulas. `usedRatio` é guardado contra divisão por zero
 * quando ainda não há margem (pouquíssimas aulas → maxAbsences 0).
 */
export function absenceBudget(attendance: Attendance): AbsenceBudget {
  const { totalClasses, absences } = attendance;
  const maxAbsences = Math.floor(totalClasses * (1 - MIN_ATTENDANCE / 100));
  const remaining = maxAbsences - absences;
  const usedRatio = maxAbsences > 0 ? Math.min(1, absences / maxAbsences) : absences > 0 ? 1 : 0;
  return { maxAbsences, remaining, usedRatio };
}

/** Microcópia da situação de faltas (rodapé do card / coluna da tabela). */
export function attendanceBudgetLabel(attendance: Attendance): { label: string; className: string } {
  if (attendance.totalClasses <= 0) return { label: 'Sem aulas', className: 'text-muted-foreground' };
  const { remaining } = absenceBudget(attendance);
  if (remaining > 0) return { label: `Pode faltar +${remaining}`, className: 'text-muted-foreground' };
  if (remaining === 0) return { label: 'Limite atingido', className: 'text-amber-700' };
  return { label: 'Limite excedido', className: 'text-red-700' };
}

export interface AttendancePresentation {
  label: string;
  textClass: string;
  bgClass: string;
}

/** Rótulo/cores da situação de frequência, derivados do nível de status. */
export function attendancePresentation(level: StatusLevel): AttendancePresentation {
  switch (level) {
    case 'danger':
      return { label: 'Em risco', textClass: 'text-red-700', bgClass: 'bg-red-100' };
    case 'warning':
      return { label: 'Atenção', textClass: 'text-amber-700', bgClass: 'bg-amber-100' };
    default:
      return { label: 'Em dia', textClass: 'text-emerald-700', bgClass: 'bg-emerald-100' };
  }
}

/** Tom suave para a trilha do anel de frequência, por nível de status. */
export const ATTENDANCE_TRACK_TONE: Record<StatusLevel, string> = {
  ok: '#d1fae5', // emerald-100
  warning: '#fef3c7', // amber-100
  danger: '#fee2e2', // red-100
};

/** Nível de risco combinado de uma disciplina (nota OU frequência). */
export function subjectRiskLevel(subject: SubjectData): StatusLevel {
  const grade = gradeStatus(subjectAverage(subject.grades));
  const attendance = attendanceStatus(attendancePercent(subject.attendance));
  // Pior dos dois manda.
  const levels: StatusLevel[] = [grade.level, attendance.level];
  if (levels.includes('danger')) return 'danger';
  if (levels.includes('warning')) return 'warning';
  return 'ok';
}

export interface StudentSummary {
  /** Disciplinas ativas em situação de risco (nota < 6 ou freq < 75%). */
  subjectsAtRisk: SubjectData[];
  /** Disciplina com a menor média entre as em risco (foco de atenção). */
  worstSubject: SubjectData | null;
  /** Média da pior disciplina (atalho para exibição). */
  worstSubjectAverage: number;
  /** Quantidade de disciplinas com status 'concluído'. */
  completedCount: number;
  /** true quando nenhuma disciplina ativa está em risco. */
  allClear: boolean;
}

/** Considera apenas matrículas ativas (ou sem status) para fins de risco. */
const isActive = (s: SubjectData) => s.status === undefined || s.status === 'ativo';

/** Deriva os números do painel de situação a partir do array de disciplinas. */
export function summarizeStudent(student: Student): StudentSummary {
  const subjects = student.subjects ?? [];

  const subjectsAtRisk = subjects
    .filter(isActive)
    .filter((s) => subjectRiskLevel(s) === 'danger');

  const worstSubject = subjectsAtRisk.reduce<SubjectData | null>((worst, s) => {
    if (worst === null) return s;
    return subjectAverage(s.grades) < subjectAverage(worst.grades) ? s : worst;
  }, null);

  const completedCount = subjects.filter((s) => s.status === 'concluído').length;

  return {
    subjectsAtRisk,
    worstSubject,
    worstSubjectAverage: worstSubject ? subjectAverage(worstSubject.grades) : 0,
    completedCount,
    allClear: subjectsAtRisk.length === 0,
  };
}
