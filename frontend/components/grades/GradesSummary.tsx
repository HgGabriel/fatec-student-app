import { View, Text } from 'react-native';
import { AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { Student, SubjectData } from '@/types/student';
import { subjectAverage, gradeStatus, PASSING_GRADE } from '@/lib/academicStatus';

interface GradesSummaryProps {
  student: Student;
}

/** Métrica numérica de uma coluna do resumo. */
function Metric({ label, value, valueClass }: { label: string; value: string; valueClass: string }) {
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

/**
 * Cabeçalho-resumo enxuto da tela de Notas: média geral, disciplinas em risco e
 * concluídas, mais uma linha de destaque (pior se houver risco, senão melhor).
 *
 * Risco aqui é medido SÓ por nota (`gradeStatus`), de propósito, para casar com os
 * badges dos cards desta tela — diferente do StatsRow do dashboard, que considera
 * nota OU frequência via `summarizeStudent`.
 */
export function GradesSummary({ student }: GradesSummaryProps) {
  const subjects = student.subjects ?? [];
  const active = subjects.filter(isActive);
  const aboveAverage = active.filter((s) => subjectAverage(s.grades) >= PASSING_GRADE).length;

  const atRisk = active.filter((s) => gradeStatus(subjectAverage(s.grades)).level === 'danger');
  const graded = active.filter((s) => subjectAverage(s.grades) > 0);

  const worst = atRisk.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return subjectAverage(s.grades) < subjectAverage(acc.grades) ? s : acc;
  }, null);

  const best = graded.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return subjectAverage(s.grades) > subjectAverage(acc.grades) ? s : acc;
  }, null);

  const gradeStyle = gradeStatus(student.averageGrade);
  const riskCount = atRisk.length;
  const highlight = riskCount > 0 ? worst : best;

  return (
    <View className="mb-5 rounded-2xl border border-border/40 bg-card p-4 shadow-sm">
      <View className="flex-row items-center">
        <Metric
          label="Média Geral"
          value={student.averageGrade.toFixed(1)}
          valueClass={gradeStyle.textClass}
        />
        <View className="h-10 w-px bg-border/60" />
        <Metric
          label="Em Risco"
          value={String(riskCount)}
          valueClass={riskCount > 0 ? 'text-red-600' : 'text-emerald-600'}
        />
        <View className="h-10 w-px bg-border/60" />
        <Metric
          label="Acima da Média"
          value={String(aboveAverage)}
          valueClass={aboveAverage > 0 ? 'text-emerald-600' : 'text-foreground'}
        />
      </View>

      {highlight ? (
        <View className="mt-3 flex-row items-center gap-2 border-t border-border/40 pt-3">
          {riskCount > 0 ? (
            <AlertTriangle size={14} color="#ef4444" />
          ) : (
            <CheckCircle2 size={14} color="#10b981" />
          )}
          <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
            {riskCount > 0 ? 'Atenção: ' : 'Melhor desempenho: '}
            <Text className="font-semibold text-foreground">{highlight.subject.name}</Text>
            {` · média ${subjectAverage(highlight.grades).toFixed(1)}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
