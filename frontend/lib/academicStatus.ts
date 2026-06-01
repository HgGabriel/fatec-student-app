import { Grade, Attendance, SubjectData, Student } from '@/types/student';
import { colors } from '@/lib/colors';

/** Linha de aprovação por média (FATEC). */
export const PASSING_GRADE = 6.0;
/** Frequência mínima para não reprovar por falta (FATEC). */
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

/** Status de um percentual de frequência conforme o mínimo da FATEC. */
export function attendanceStatus(percent: number): StatusStyle {
  if (percent < MIN_ATTENDANCE) return styleFor('danger');
  if (percent < MIN_ATTENDANCE + ATTENDANCE_WARNING_MARGIN) return styleFor('warning');
  return styleFor('ok');
}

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
