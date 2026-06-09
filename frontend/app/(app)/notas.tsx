import {
  View,
  Text,
  RefreshControl,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { useStudent } from '@/hooks/useStudent';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { GradeCard } from '@/components/grades/GradeCard';
import { GradeCardSkeleton } from '@/components/grades/GradeCardSkeleton';
import { GradesSummary } from '@/components/grades/GradesSummary';
import { GradesTable, GradesTableSkeleton } from '@/components/grades/GradesTable';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { useTopBar, useTopBarScrollHandler } from '@/lib/topBarContext';
import { subjectAverage, gradeStatus, gradePresentation } from '@/lib/academicStatus';
import { fmt1 } from '@/components/ui/MetricRow';
import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

/** Linha compacta de disciplina para tablet/layout alternativo */
function GradeLineItem({ subjectData }: { subjectData: any }) {
  const router = useRouter();
  const { subject, grades, professor } = subjectData;
  const average = subjectAverage(grades);
  const status = gradeStatus(average);
  const pres = gradePresentation(subjectData);
  const hasGrades = average > 0;

  const goToDetail = () =>
    router.push({ pathname: '/disciplina/[id]', params: { id: subject.code } });

  return (
    <Pressable
      onPress={goToDetail}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      className="mb-2 flex-row items-center gap-3 rounded-xl border border-border/40 bg-card p-4 active:bg-muted/30">
      {/* Faixa de status */}
      <View className="h-10 w-1.5 rounded-full" style={{ backgroundColor: status.colorHex }} />

      {/* Nome e professor */}
      <View className="flex-1">
        <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
          {subject.name}
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {professor}
        </Text>
      </View>

      {/* Notas em linha horizontal */}
      <View className="flex-row gap-1.5">
        {Object.entries(grades)
          .filter(([_, v]) => v !== null)
          .slice(0, 3)
          .map(([key, value]: [string, any]) => (
            <View key={key} className="items-center rounded-md bg-muted/40 px-2 py-1">
              <Text className="text-[10px] font-bold text-muted-foreground">{key}</Text>
              <Text className={`text-xs font-bold ${gradeStatus(value).textClass}`}>
                {fmt1(value)}
              </Text>
            </View>
          ))}
      </View>

      {/* Média destacada */}
      {hasGrades && (
        <View className={`items-center rounded-lg px-2.5 py-1 ${status.bgClass}`}>
          <Text className={`text-base font-bold ${status.textClass}`}>{fmt1(average)}</Text>
        </View>
      )}

      {/* Situação badge */}
      <View className={`rounded-full px-2 py-1 ${pres.bgClass}`}>
        <Text className={`text-[10px] font-bold ${pres.textClass}`}>{pres.label}</Text>
      </View>

      {/* Chevron */}
      <ChevronRight size={16} color="#9ca3af" />
    </Pressable>
  );
}

export default function NotasScreen() {
  const { isConnected } = useNetworkStatus();
  const { student, loading, error, refetch } = useStudent();
  const { width } = useWindowDimensions();

  useTopBar({ title: 'Notas', subtitle: 'Desempenho por disciplina' });
  const scrollHandler = useTopBarScrollHandler();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const isTablet = width >= BREAKPOINTS.md && width < BREAKPOINTS.lg;
  const isDesktop = width >= BREAKPOINTS.lg;
  const subjects = student?.subjects ?? [];

  // Ordenação: disciplinas em risco no topo
  const sortedSubjects = useMemo(() => {
    const copy = [...subjects];
    copy.sort((a, b) => {
      const avgA = subjectAverage(a.grades);
      const avgB = subjectAverage(b.grades);
      return avgA - avgB;
    });
    return copy;
  }, [subjects]);

  if (loading && !student) {
    return (
      <View className="flex-1 bg-background">
        <View className="mx-auto w-full max-w-5xl px-4 pt-2">
          {isDesktop ? (
            <GradesTableSkeleton />
          ) : (
            <View className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <View key={i} className="mb-2 h-20 rounded-xl bg-muted/40" />
              ))}
            </View>
          )}
        </View>
      </View>
    );
  }

  if (error && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <AlertTriangle className="mb-4 text-destructive" size={48} color="#ef4444" />
        <Text className="mb-2 text-xl font-bold text-foreground">Erro ao carregar notas</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error.message || 'Não foi possível carregar as notas.'}
        </Text>
        <Pressable
          onPress={refetch}
          className="min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-3 active:opacity-70">
          <Text className="font-bold text-white">Tentar Novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        className="flex-1 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#B20000']} />
        }>
        <View className="mx-auto w-full max-w-5xl">
          {isConnected === false && (
            <View className="mb-4 flex-row items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
              <View className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <Text className="text-sm font-medium text-amber-700">
                Você está offline. Exibindo notas em cache.
              </Text>
            </View>
          )}

          {student ? <GradesSummary student={student} /> : null}

          {subjects.length === 0 ? (
            <View className="items-center justify-center py-16">
              <Text className="text-lg text-muted-foreground">Nenhuma disciplina encontrada.</Text>
            </View>
          ) : isDesktop ? (
            <GradesTable subjects={sortedSubjects} />
          ) : isTablet ? (
            <View>
              {sortedSubjects.map((item) => (
                <GradeLineItem key={item.subject.code} subjectData={item} />
              ))}
            </View>
          ) : (
            <View>
              {sortedSubjects.map((item) => (
                <View key={item.subject.code} className="mb-3">
                  <GradeCard subjectData={item} />
                </View>
              ))}
            </View>
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
}
