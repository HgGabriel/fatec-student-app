import { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronsUpDown, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';
import { subjectAverage, gradeStatus, gradePresentation } from '@/lib/academicStatus';
import { fmt1 } from '@/components/ui/MetricRow';
import { Skeleton } from '@/components/ui/skeleton';

interface GradesTableProps {
  /** Todas as disciplinas; a tabela ordena (mais em risco no topo). */
  subjects: SubjectData[];
}

/** Proporções de cada coluna (flexbox) — compartilhadas por header, linhas e skeleton. */
const COL = { subject: 2.4, partials: 2.6, average: 1, status: 1.5, chevron: 0.4 } as const;

const HEADER_CLASS = 'text-[11px] font-bold uppercase tracking-wider text-muted-foreground';

/** Ordem fixa das avaliações; só as não-nulas são exibidas. */
const GRADE_KEYS = ['P1', 'P2', 'T', 'P3'] as const;

type SortDir = 'desc' | 'asc';

/**
 * Rich Data-Table de notas (apenas desktop, ≥1024px). Espelha a AttendanceTable:
 * linhas borderless guiadas por espaço em branco, comparação por coluna e estado
 * crítico realçado. A linha inteira navega para o detalhe (chevron à direita),
 * sem CTA redundante. Mostra só as avaliações lançadas (sem P3 vazio forçado) e a
 * situação humanizada — sem veredito prematuro de "Aprovado".
 */
export function GradesTable({ subjects }: GradesTableProps) {
  const router = useRouter();
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  // Ordena por média; disciplinas sem notas vão sempre para o fim.
  const rows = useMemo(() => {
    const copy = [...subjects];
    copy.sort((a, b) => {
      const avgA = subjectAverage(a.grades);
      const avgB = subjectAverage(b.grades);
      const aNo = avgA <= 0;
      const bNo = avgB <= 0;
      if (aNo && bNo) return 0;
      if (aNo) return 1;
      if (bNo) return -1;
      return sortDir === 'asc' ? avgA - avgB : avgB - avgA;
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
        <Text style={{ flex: COL.partials }} className={HEADER_CLASS}>
          Avaliações Parciais
        </Text>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <Pressable
          onPress={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
          style={{ flex: COL.average }}
          className="flex-row items-center justify-center gap-1">
          <Text className={HEADER_CLASS}>Média</Text>
          <ChevronsUpDown size={12} color="#9ca3af" />
        </Pressable>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <Text style={{ flex: COL.status }} className={`${HEADER_CLASS} text-center`}>
          Situação
        </Text>
        <View style={{ flex: COL.chevron }} />
      </View>

      {/* Linhas */}
      {rows.map((item, i) => {
        const { grades } = item;
        const average = subjectAverage(grades);
        const hasGrades = average > 0;
        const status = gradeStatus(average);
        const pres = gradePresentation(item);
        const isLast = i === rows.length - 1;
        const filled = GRADE_KEYS.filter((k) => grades[k] !== null);

        return (
          <Pressable
            key={item.subject.code}
            onPress={() => goToDetail(item.subject.code)}
            className={`group flex-row items-center py-4 ${isLast ? '' : 'border-b border-border/30'} hover:bg-muted/30`}>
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

            {/* Avaliações Parciais (só as lançadas), em segmentos */}
            <View style={{ flex: COL.partials }} className="flex-row flex-wrap items-center gap-2 pr-3">
              {filled.length === 0 ? (
                <Text className="text-xs text-muted-foreground">Sem notas lançadas</Text>
              ) : (
                filled.map((k) => (
                  <View key={k} className="flex-row items-center gap-1.5 rounded-lg border border-border/10 bg-muted/30 px-2.5 py-1">
                    <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{k}</Text>
                    <Text className={`text-sm font-bold ${gradeStatus(grades[k] as number).textClass}`}>
                      {fmt1(grades[k] as number)}
                    </Text>
                  </View>
                ))
              )}
            </View>

            <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />

            {/* Média */}
            <View style={{ flex: COL.average }} className="items-center">
              {hasGrades ? (
                <Text className={`text-base font-bold ${status.textClass}`}>{fmt1(average)}</Text>
              ) : (
                <Text className="text-base font-bold text-muted-foreground/50">--</Text>
              )}
            </View>

            <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />

            {/* Situação */}
            <View style={{ flex: COL.status }} className="items-center">
              <View className={`rounded-full px-2.5 py-1 ${pres.bgClass}`}>
                <Text className={`text-[11px] font-bold ${pres.textClass}`}>{pres.label}</Text>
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
export function GradesTableSkeleton() {
  return (
    <View className="overflow-hidden rounded-2xl border border-border/40 bg-card px-4">
      <View className="flex-row items-center border-b border-border/40 pb-2 pt-3">
        <View style={{ flex: COL.subject }} className="pr-3">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.partials }} className="pr-3">
          <Skeleton className="h-3 w-16 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.average }} className="pr-3 items-center">
          <Skeleton className="h-3 w-12 rounded" />
        </View>
        <View className="mx-3 h-4 w-[1px] bg-border/70" />
        <View style={{ flex: COL.status }} className="pr-3 items-center">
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
          <View style={{ flex: COL.partials }} className="flex-row gap-1.5 pr-3">
            <Skeleton className="h-5 w-12 rounded-md" />
            <Skeleton className="h-5 w-12 rounded-md" />
            <Skeleton className="h-5 w-12 rounded-md" />
          </View>
          <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />
          <View style={{ flex: COL.average }} className="items-center">
            <Skeleton className="h-7 w-12 rounded-lg" />
          </View>
          <View className="mx-3 h-8 w-[1px] bg-border/55 self-center" />
          <View style={{ flex: COL.status }} className="items-center">
            <Skeleton className="h-6 w-20 rounded-full" />
          </View>
          <View style={{ flex: COL.chevron }} className="items-end">
            <Skeleton className="h-4 w-4 rounded" />
          </View>
        </View>
      ))}
    </View>
  );
}
