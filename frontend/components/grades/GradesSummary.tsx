import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native';
import { Student, SubjectData } from '@/types/student';
import { subjectAverage, gradeStatus, PASSING_GRADE } from '@/lib/academicStatus';
import { MetricRow, fmt1 } from '@/components/ui/MetricRow';
import { colors } from '@/lib/colors';

interface GradesSummaryProps {
  student: Student;
}

const isActive = (s: SubjectData) => s.status === undefined || s.status === 'ativo';

/** Stat compacto da faixa de distribuição: ícone colorido + contagem + rótulo. */
function DistributionStat({
  icon: Icon,
  color,
  count,
  label,
}: {
  icon: LucideIcon;
  color: string;
  count: number;
  label: string;
}) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon size={14} color={color} />
      <Text className="text-xs text-muted-foreground">
        <Text className="font-bold text-foreground">{count}</Text> {label}
      </Text>
    </View>
  );
}

/**
 * Cabeçalho-resumo da tela de Notas: a Média Geral como métrica-herói (barra +
 * marcador da linha de aprovação 6,0), a distribuição das disciplinas e uma
 * linha de destaque acionável (pior se houver risco, senão melhor).
 *
 * Reaproveita o `MetricRow` do Resumo Acadêmico (perfil) para manter o mesmo
 * vocabulário visual. Risco aqui é medido SÓ por nota (`gradeStatus`), de
 * propósito, para casar com os badges dos cards/tabela desta tela.
 */
export function GradesSummary({ student }: GradesSummaryProps) {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const subjects = student.subjects ?? [];
  const active = subjects.filter(isActive);
  const aboveAverage = active.filter((s) => subjectAverage(s.grades) >= PASSING_GRADE).length;

  const atRisk = active.filter((s) => gradeStatus(subjectAverage(s.grades)).level === 'danger');
  const graded = active.filter((s) => subjectAverage(s.grades) > 0);
  const inProgress = active.length - graded.length;

  const best = graded.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return subjectAverage(s.grades) > subjectAverage(acc.grades) ? s : acc;
  }, null);

  const avg = student.averageGrade;
  const gradeStyle = gradeStatus(avg);
  const riskCount = atRisk.length;
  
  const sortedAtRisk = [...atRisk].sort((a, b) => subjectAverage(a.grades) - subjectAverage(b.grades));

  // Microcópia acionável: o que a média realmente significa para o aluno.
  const gradeCaption =
    avg <= 0
      ? 'Nenhuma nota lançada'
      : gradeStyle.level === 'danger'
        ? 'Abaixo da média mínima'
        : gradeStyle.level === 'warning'
          ? 'No limite da aprovação'
          : `${fmt1(avg - PASSING_GRADE)} acima do mínimo`;

  return (
    <View className="mb-5 rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
      {/* Cabeçalho com veredito da tela */}
      <Pressable
        onPress={() => setIsCollapsed(!isCollapsed)}
        className={`flex-row items-center justify-between active:opacity-85 ${isCollapsed ? '' : 'mb-5'}`}>
        <View className="flex-row items-center gap-2">
          <Text className="text-lg font-bold text-foreground">Visão Geral</Text>
          {isCollapsed ? (
            <ChevronDown size={18} color={colors.light.mutedForeground} />
          ) : (
            <ChevronUp size={18} color={colors.light.mutedForeground} />
          )}
        </View>

        <View
          className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
            riskCount === 0 ? 'bg-emerald-100' : 'bg-red-100'
          }`}>
          {riskCount === 0 ? (
            <CheckCircle2 size={13} color="#10b981" />
          ) : (
            <AlertTriangle size={13} color={colors.light.destructive} />
          )}
          <Text className={`text-xs font-bold ${riskCount === 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {riskCount === 0 ? 'Tudo em dia' : `${riskCount} em risco`}
          </Text>
        </View>
      </Pressable>

      {!isCollapsed && (
        <>
          {/* Métrica-herói: Média Geral contextualizada pela linha de aprovação (6,0) */}
          <MetricRow
            icon={Award}
            label="Média Geral"
            value={fmt1(avg)}
            valueSuffix=" /10"
            valueColor={gradeStyle.level === 'ok' ? colors.light.foreground : gradeStyle.colorHex}
            barColor={gradeStyle.colorHex}
            fillPercent={(avg / 10) * 100}
            thresholdPercent={(PASSING_GRADE / 10) * 100}
            thresholdLabel={`mín. ${fmt1(PASSING_GRADE)}`}
            caption={gradeCaption}
            captionClass={gradeStyle.textClass}
          />

          <View className="my-4 h-px bg-border/40" />

          {/* Distribuição das disciplinas (casa 1:1 com os badges da tabela) */}
          <View className="flex-row flex-wrap items-center gap-x-5 gap-y-2">
            <DistributionStat
              icon={AlertTriangle}
              color={colors.light.destructive}
              count={riskCount}
              label="em risco"
            />
            <DistributionStat icon={CheckCircle2} color="#10b981" count={aboveAverage} label="acima da média" />
            <DistributionStat
              icon={Circle}
              color={colors.light.mutedForeground}
              count={inProgress}
              label="em progresso"
            />
          </View>

          {/* Destaque acionável: lista disciplinas em risco ou destaca a melhor */}
          {riskCount > 0 ? (
            <View className="mt-4 border-t border-border/40 pt-3 gap-2">
              {sortedAtRisk.map((subjectData) => (
                <Pressable
                  key={subjectData.subject.code}
                  onPress={() =>
                    router.push({
                      pathname: '/disciplina/[id]',
                      params: { id: subjectData.subject.code },
                    })
                  }
                  className="flex-row items-center gap-2 rounded-lg p-1.5 hover:bg-muted/30 active:bg-muted/50">
                  <AlertTriangle size={14} color="#ef4444" />
                  <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                    Atenção: <Text className="font-semibold text-foreground">{subjectData.subject.name}</Text>
                    {` · média ${fmt1(subjectAverage(subjectData.grades))}`}
                  </Text>
                  <ChevronRight size={14} color="#9ca3af" />
                </Pressable>
              ))}
            </View>
          ) : best ? (
            <View className="mt-4 border-t border-border/40 pt-3">
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/disciplina/[id]',
                    params: { id: best.subject.code },
                  })
                }
                className="flex-row items-center gap-2 rounded-lg p-1.5 hover:bg-muted/30 active:bg-muted/50">
                <CheckCircle2 size={14} color="#10b981" />
                <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                  Melhor desempenho: <Text className="font-semibold text-foreground">{best.subject.name}</Text>
                  {` · média ${fmt1(subjectAverage(best.grades))}`}
                </Text>
                <ChevronRight size={14} color="#9ca3af" />
              </Pressable>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
