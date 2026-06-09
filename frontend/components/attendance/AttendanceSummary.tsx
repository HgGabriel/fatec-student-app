import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
} from 'lucide-react-native';
import { Student, SubjectData } from '@/types/student';
import { attendancePercent, attendanceStatus, MIN_ATTENDANCE } from '@/lib/academicStatus';
import { colors } from '@/lib/colors';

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
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const subjects = student.subjects ?? [];
  const active = subjects.filter(isActive);

  const atRisk = active.filter(
    (s) => hasClasses(s) && attendancePercent(s.attendance) < MIN_ATTENDANCE
  );
  const tracked = active.filter(hasClasses);

  const best = tracked.reduce<SubjectData | null>((acc, s) => {
    if (acc === null) return s;
    return attendancePercent(s.attendance) > attendancePercent(acc.attendance) ? s : acc;
  }, null);

  const rateStyle = attendanceStatus(student.attendanceRate);
  const riskCount = atRisk.length;

  const sortedAtRisk = [...atRisk].sort((a, b) => attendancePercent(a.attendance) - attendancePercent(b.attendance));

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
          {/* Métricas de Frequência */}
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
                    {` · ${attendancePercent(subjectData.attendance).toFixed(0)}% de frequência`}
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
                  Melhor frequência: <Text className="font-semibold text-foreground">{best.subject.name}</Text>
                  {` · ${attendancePercent(best.attendance).toFixed(0)}%`}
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
