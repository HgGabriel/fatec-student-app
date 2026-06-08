import {
  View,
  Text,
  RefreshControl,
  Pressable,
  useWindowDimensions,
  type DimensionValue,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { AlertTriangle } from 'lucide-react-native';
import { useStudent } from '@/hooks/useStudent';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { GradeCard } from '@/components/grades/GradeCard';
import { GradeCardSkeleton } from '@/components/grades/GradeCardSkeleton';
import { GradesSummary } from '@/components/grades/GradesSummary';
import { GradesTable, GradesTableSkeleton } from '@/components/grades/GradesTable';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { useTopBar, useTopBarScrollHandler } from '@/lib/topBarContext';

import { useCallback } from 'react';

export default function NotasScreen() {
  const { isConnected } = useNetworkStatus();
  const { student, loading, error, refetch } = useStudent();
  const { width } = useWindowDimensions();

  useTopBar({ title: 'Notas', subtitle: 'Desempenho por disciplina' });
  const scrollHandler = useTopBarScrollHandler();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Grid responsivo: 1 col (mobile) / 2 (≥md) / 3 (≥lg). Mesma técnica JS do StatsRow.
  const columns = width >= BREAKPOINTS.lg ? 3 : width >= BREAKPOINTS.md ? 2 : 1;
  const cellWidth = `${100 / columns}%` as DimensionValue;
  // Desktop (≥lg) troca o grid de cards pela Rich Data-Table; abaixo disso, cards.
  const isDesktop = width >= BREAKPOINTS.lg;
  const subjects = student?.subjects ?? [];

  if (loading && !student) {
    return (
      <View className="flex-1 bg-background">
        <View className="mx-auto w-full max-w-5xl px-4 pt-2">
          {isDesktop ? (
            <GradesTableSkeleton />
          ) : (
            <View className="-mx-2 flex-row flex-wrap">
              {Array.from({ length: columns * 2 }).map((_, i) => (
                <View key={i} style={{ width: cellWidth }} className="mb-4 px-2">
                  <GradeCardSkeleton />
                </View>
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
            <GradesTable subjects={subjects} />
          ) : (
            <View className="-mx-2 flex-row flex-wrap">
              {subjects.map((item) => (
                <View key={item.subject.code} style={{ width: cellWidth }} className="mb-4 px-2">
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
