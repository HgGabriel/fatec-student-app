import { View, Text } from 'react-native';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  CalendarX,
  type LucideIcon,
} from 'lucide-react-native';
import { Student } from '@/types/student';
import {
  summarizeStudent,
  gradeStatus,
  attendanceStatus,
  absenceBudget,
  PASSING_GRADE,
  MIN_ATTENDANCE,
} from '@/lib/academicStatus';
import { colors } from '@/lib/colors';
import { MetricRow, fmt1 } from '@/components/ui/MetricRow';

interface AcademicSummaryProps {
  student: Student;
}

export function AcademicSummary({ student }: AcademicSummaryProps) {
  const { averageGrade, attendanceRate, totalSubjects, totalAbsences, subjects } = student;

  const summary = summarizeStudent(student);
  const gradeStyle = gradeStatus(averageGrade);
  const attendanceStyle = attendanceStatus(attendanceRate);
  const riskCount = summary.subjectsAtRisk.length;

  // Orçamento de faltas agregado: soma todas as disciplinas para casar com a
  // taxa de frequência global vinda do backend (mesma base de cálculo).
  const aggregate = subjects.reduce(
    (acc, s) => ({
      totalClasses: acc.totalClasses + s.attendance.totalClasses,
      absences: acc.absences + s.attendance.absences,
    }),
    { totalClasses: 0, absences: 0 }
  );
  const budget = absenceBudget(aggregate);

  // Microcópia acionável: o que o número realmente significa para o aluno.
  const gradeCaption =
    averageGrade <= 0
      ? 'Nenhuma nota lançada'
      : gradeStyle.level === 'danger'
        ? 'Abaixo da média mínima'
        : gradeStyle.level === 'warning'
          ? 'No limite da aprovação'
          : `${fmt1(averageGrade - PASSING_GRADE)} acima do mínimo`;

  const attendanceCaption =
    aggregate.totalClasses <= 0
      ? 'Sem aulas registradas'
      : budget.remaining > 0
        ? `Pode faltar mais ${budget.remaining} ${budget.remaining === 1 ? 'aula' : 'aulas'}`
        : budget.remaining === 0
          ? 'Limite de faltas atingido'
          : 'Limite de faltas excedido';

  return (
    <View className="rounded-3xl border border-border/40 bg-card p-6 shadow-sm md:flex-1">
      {/* Cabeçalho com veredito acadêmico */}
      <View className="mb-6 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">Resumo Acadêmico</Text>

        <View
          className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
            summary.allClear
              ? 'bg-emerald-100 dark:bg-emerald-900/30'
              : 'bg-red-100 dark:bg-red-900/30'
          }`}>
          {summary.allClear ? (
            <CheckCircle2 size={13} color="#10b981" />
          ) : (
            <AlertTriangle size={13} color={colors.light.destructive} />
          )}
          <Text
            className={`text-xs font-bold ${
              summary.allClear ? 'text-emerald-700' : 'text-red-600'
            }`}>
            {summary.allClear ? 'Tudo em dia' : `${riskCount} em risco`}
          </Text>
        </View>
      </View>

      <View className="gap-5">
        {/* Média Geral — contextualizada pela linha de aprovação (6,0) */}
        <MetricRow
          icon={Award}
          label="Média Geral"
          value={fmt1(averageGrade)}
          valueSuffix=" /10"
          valueColor={gradeStyle.level === 'ok' ? colors.light.foreground : gradeStyle.colorHex}
          barColor={gradeStyle.colorHex}
          fillPercent={(averageGrade / 10) * 100}
          thresholdPercent={(PASSING_GRADE / 10) * 100}
          thresholdLabel={`mín. ${fmt1(PASSING_GRADE)}`}
          caption={gradeCaption}
          captionClass={gradeStyle.textClass}
        />

        <View className="h-px bg-border/40" />

        {/* Frequência — contextualizada pelo orçamento de faltas (75%) */}
        <MetricRow
          icon={CalendarCheck}
          label="Frequência"
          value={`${Math.round(attendanceRate)}`}
          valueSuffix="%"
          valueColor={
            attendanceStyle.level === 'ok' ? colors.light.foreground : attendanceStyle.colorHex
          }
          barColor={attendanceStyle.colorHex}
          fillPercent={attendanceRate}
          thresholdPercent={MIN_ATTENDANCE}
          thresholdLabel={`mín. ${MIN_ATTENDANCE}%`}
          caption={attendanceCaption}
          captionClass={attendanceStyle.textClass}
        />
      </View>

      {/* Rodapé: metadados secundários, sem competir com as métricas principais */}
      <View className="mt-6 flex-row flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/40 pt-4">
        <FooterStat icon={BookOpen} value={totalSubjects} label="disciplinas" />
        {summary.completedCount > 0 && (
          <FooterStat icon={CheckCircle2} value={summary.completedCount} label="concluídas" />
        )}
        <FooterStat icon={CalendarX} value={totalAbsences} label="faltas no total" />
      </View>
    </View>
  );
}

/** Estatística secundária do rodapé (valor em destaque + rótulo discreto). */
function FooterStat({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon size={14} color={colors.light.mutedForeground} />
      <Text className="text-xs text-muted-foreground">
        <Text className="font-bold text-foreground">{value}</Text> {label}
      </Text>
    </View>
  );
}
