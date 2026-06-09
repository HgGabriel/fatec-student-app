import { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronsUpDown, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';
import {
  attendancePercent,
  attendanceStatus,
  attendancePresentation,
  absenceBudget,
  attendanceBudgetLabel,
  ATTENDANCE_TRACK_TONE,
} from '@/lib/academicStatus';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Skeleton } from '@/components/ui/skeleton';

interface AttendanceTableProps {
  /** Disciplinas com aulas registradas (totalClasses > 0). */
  subjects: SubjectData[];
}

/** Proporções de cada coluna (flexbox) — compartilhadas pelo header, linhas e skeleton. */
const COL = { subject: 2.5, progress: 1, status: 1, budget: 2, chevron: 0.4 } as const;

const HEADER_CLASS = 'text-[11px] font-bold uppercase tracking-wider text-muted-foreground';

type SortDir = 'desc' | 'asc';

/**
 * Rich Data-Table de frequência (apenas desktop, ≥1024px). Prioriza a comparação
 * por coluna e a "margem de faltas consumida" sobre o relato de dados brutos.
 * Linhas borderless guiadas por espaço em branco; estado crítico realçado.
 */
export function AttendanceTable({ subjects }: AttendanceTableProps) {
  const router = useRouter();
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  // Ordena pela margem de faltas já consumida (coluna "Gestão de Faltas").
  const rows = useMemo(() => {
    const copy = [...subjects];
    copy.sort((a, b) => {
      const ra = absenceBudget(a.attendance).usedRatio;
      const rb = absenceBudget(b.attendance).usedRatio;
      return sortDir === 'desc' ? rb - ra : ra - rb;
    });
    return copy;
  }, [subjects, sortDir]);

  const goToDetail = (code: string) =>
    router.push({ pathname: '/disciplina/[id]', params: { id: code } });

  return (
    <View className="overflow-hidden rounded-2xl border border-border/40 bg-card px-4">
      {/* Cabeçalho */}
      <View className="flex-row items-center border-b border-border/40 pb-2 pt-3">
        <Text style={{ flex: COL.subject }} className={HEADER_CLASS}>
          Disciplina
        </Text>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <Text style={{ flex: COL.progress }} className={`${HEADER_CLASS} text-center`}>
          Progresso
        </Text>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <Text style={{ flex: COL.status }} className={`${HEADER_CLASS} text-center`}>
          Status
        </Text>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <Pressable
          onPress={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
          style={{ flex: COL.budget }}
          className="flex-row items-center gap-1">
          <Text className={HEADER_CLASS}>Gestão de Faltas</Text>
          <ChevronsUpDown size={12} color="#9ca3af" />
        </Pressable>
        <View style={{ flex: COL.chevron }} />
      </View>

      {/* Linhas */}
      {rows.map((item, i) => {
        const { attendance } = item;
        const percent = attendancePercent(attendance);
        const status = attendanceStatus(percent);
        const pres = attendancePresentation(status.level);
        const budget = absenceBudget(attendance);
        const budgetLabel = attendanceBudgetLabel(attendance);
        const isLast = i === rows.length - 1;

        return (
          <Pressable
            key={item.subject.code}
            onPress={() => goToDetail(item.subject.code)}
            className={`flex-row items-center py-4 ${isLast ? '' : 'border-b border-border/30'} hover:bg-muted/30`}>
            {/* Disciplina */}
            <View style={{ flex: COL.subject }} className="pr-3">
              <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
                {item.subject.name}
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground" numberOfLines={1}>
                {item.professor}
              </Text>
            </View>

            <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />

            {/* Progresso (donut) */}
            <View style={{ flex: COL.progress }} className="items-center">
              <ProgressRing
                percent={percent}
                color={status.colorHex}
                size={44}
                strokeWidth={5}
                trackColor={ATTENDANCE_TRACK_TONE[status.level]}
              />
            </View>

            <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />

            {/* Status */}
            <View style={{ flex: COL.status }} className="items-center">
              <View className={`rounded-full px-2.5 py-1 ${pres.bgClass}`}>
                <Text className={`text-[11px] font-bold ${pres.textClass}`}>{pres.label}</Text>
              </View>
            </View>

            <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />

            {/* Gestão de Faltas (margem consumida) */}
            <View style={{ flex: COL.budget }} className="pr-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-foreground">
                  {attendance.absences}/{budget.maxAbsences}
                </Text>
                <Text className={`text-[11px] font-medium ${budgetLabel.className}`} numberOfLines={1}>
                  {budgetLabel.label}
                </Text>
              </View>
              <View className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full"
                  style={{ width: `${budget.usedRatio * 100}%`, backgroundColor: status.colorHex }}
                />
              </View>
            </View>

            {/* Chevron de navegação (linha inteira é clicável) */}
            <View style={{ flex: COL.chevron }} className="items-end">
              <ChevronRight size={18} color="#9ca3af" />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Placeholder com a silhueta da tabela, exibido no carregamento desktop. */
export function AttendanceTableSkeleton() {
  return (
    <View className="overflow-hidden rounded-2xl border border-border/40 bg-card px-4">
      <View className="flex-row items-center border-b border-border/40 pb-2 pt-3">
        <View style={{ flex: COL.subject }} className="pr-3">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.progress }} className="pr-3 items-center">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.status }} className="pr-3 items-center">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.budget }} className="pr-3">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View style={{ flex: COL.chevron }} />
      </View>
      {Array.from({ length: 5 }).map((_, i) => (
        <View key={i} className="flex-row items-center border-b border-border/30 py-4">
          <View style={{ flex: COL.subject }} className="gap-2 pr-3">
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="h-3 w-1/2 rounded" />
          </View>
          <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />
          <View style={{ flex: COL.progress }} className="items-center">
            <Skeleton className="h-11 w-11 rounded-full" />
          </View>
          <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />
          <View style={{ flex: COL.status }} className="items-center">
            <Skeleton className="h-6 w-16 rounded-full" />
          </View>
          <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />
          <View style={{ flex: COL.budget }} className="gap-2 pr-3">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-2 w-full rounded-full" />
          </View>
          <View style={{ flex: COL.chevron }} className="items-end">
            <Skeleton className="h-4 w-4 rounded" />
          </View>
        </View>
      ))}
    </View>
  );
}
