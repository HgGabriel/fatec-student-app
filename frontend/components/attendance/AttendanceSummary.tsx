import { View, Text } from 'react-native';
import { AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { Student, SubjectData } from '@/types/student';
import { attendancePercent, attendanceStatus, MIN_ATTENDANCE } from '@/lib/academicStatus';

interface AttendanceSummaryProps {
  student: Student;
}

/** Métrica numérica de uma coluna do resumo. */
function Metric({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass: string;
}) {
  return (
    <View className="flex-1 items-center">
      <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </Text>
      <Text className={`mt-1 text-2xl font-bold ${valueClass}`}>{value}</Text>
    </View>
  );
}

const isActive = (s: SubjectData) => s.status === undefined || s.status === 'ativo';
const hasClasses = (s: SubjectData) => s.attendance.totalClasses > 0;

/**
 * Cabeçalho-resumo da tela de Presença: frequência geral, disciplinas em risco
 * de reprovação por falta e total de faltas, mais uma linha de destaque (pior
 * frequência se houver risco, senão a melhor). Espelha o GradesSummary.
 */
export function AttendanceSummary({ student }: AttendanceSummaryProps) {
  const subjects = student.subjects ?? [];
  const active = subjects.filter(isActive);

  const atRisk = active.filter(
    (s) => hasClasses(s) && attendancePercent(s.attendance) < MIN_ATTENDANCE
  );
  const tracked = active.filter(hasClasses);

  const worst = atRisk.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return attendancePercent(s.attendance) < attendancePercent(acc.attendance) ? s : acc;
  }, null);

  const best = tracked.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return attendancePercent(s.attendance) > attendancePercent(acc.attendance) ? s : acc;
  }, null);

  const rateStyle = attendanceStatus(student.attendanceRate);
  const riskCount = atRisk.length;
  const highlight = riskCount > 0 ? worst : best;

  return (
    <View className="mb-5 rounded-2xl border border-border/40 bg-card p-4 shadow-sm">
      <View className="flex-row items-center">
        <Metric
          label="Frequência"
          value={`${student.attendanceRate.toFixed(0)}%`}
          valueClass={rateStyle.textClass}
        />
        <View className="h-10 w-px bg-border/60" />
        <Metric
          label="Em Risco"
          value={String(riskCount)}
          valueClass={riskCount > 0 ? 'text-red-600' : 'text-emerald-600'}
        />
        <View className="h-10 w-px bg-border/60" />
        <Metric label="Faltas" value={String(student.totalAbsences)} valueClass="text-foreground" />
      </View>

      {highlight ? (
        <View className="mt-3 flex-row items-center gap-2 border-t border-border/40 pt-3">
          {riskCount > 0 ? (
            <AlertTriangle size={14} color="#ef4444" />
          ) : (
            <CheckCircle2 size={14} color="#10b981" />
          )}
          <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
            {riskCount > 0 ? 'Atenção: ' : 'Melhor frequência: '}
            <Text className="font-semibold text-foreground">{highlight.subject.name}</Text>
            {` · ${attendancePercent(highlight.attendance).toFixed(0)}%`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
