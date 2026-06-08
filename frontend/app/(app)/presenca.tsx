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
import { AttendanceCard } from '@/components/attendance/AttendanceCard';
import { AttendanceCardSkeleton } from '@/components/attendance/AttendanceCardSkeleton';
import { AttendanceSummary } from '@/components/attendance/AttendanceSummary';
import { InactiveSubjects } from '@/components/attendance/InactiveSubjects';
import { AttendanceTable, AttendanceTableSkeleton } from '@/components/attendance/AttendanceTable';
import { attendancePercent } from '@/lib/academicStatus';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { useTopBar, useTopBarScrollHandler } from '@/lib/topBarContext';

import { useCallback, useMemo } from 'react';

export default function PresencaScreen() {
  const { isConnected } = useNetworkStatus();
  const { student, loading, error, refetch } = useStudent();
  const { width } = useWindowDimensions();

  useTopBar({ title: 'Presença', subtitle: 'Acompanhe sua frequência em cada disciplina' });
  const scrollHandler = useTopBarScrollHandler();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Grid responsivo: 1 col (mobile) / 2 (≥md) / 3 (≥lg). Mesma técnica de notas.tsx.
  const columns = width >= BREAKPOINTS.lg ? 3 : width >= BREAKPOINTS.md ? 2 : 1;
  const cellWidth = `${100 / columns}%` as DimensionValue;
  // Desktop (≥lg) troca o grid de cards pela Rich Data-Table; abaixo disso, cards.
  const isDesktop = width >= BREAKPOINTS.lg;
  const subjects = student?.subjects ?? [];

  // Separa o que exige atenção (com aulas, ordenado por menor frequência) das
  // disciplinas ainda sem aulas — estas vão para uma lista discreta no fim.
  const { tracked, inactive } = useMemo(() => {
    const withClasses = subjects.filter((s) => s.attendance.totalClasses > 0);
    const withoutClasses = subjects.filter((s) => s.attendance.totalClasses === 0);
    withClasses.sort((a, b) => attendancePercent(a.attendance) - attendancePercent(b.attendance));
    return { tracked: withClasses, inactive: withoutClasses };
  }, [subjects]);

  if (loading && !student) {
    return (
      <View className="flex-1 bg-background">
        <View className="mx-auto w-full max-w-5xl px-4 pt-2">
          {isDesktop ? (
            <AttendanceTableSkeleton />
          ) : (
            <View className="-mx-2 flex-row flex-wrap">
              {Array.from({ length: columns * 2 }).map((_, i) => (
                <View key={i} style={{ width: cellWidth }} className="mb-4 px-2">
                  <AttendanceCardSkeleton />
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
        <Text className="mb-2 text-xl font-bold text-foreground">Erro ao carregar frequência</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error.message || 'Não foi possível carregar os dados de frequência.'}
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
                Você está offline. Exibindo frequência em cache.
              </Text>
            </View>
          )}

          {student ? <AttendanceSummary student={student} /> : null}

          {subjects.length === 0 ? (
            <View className="items-center justify-center py-16">
              <Text className="text-lg text-muted-foreground">Nenhuma disciplina encontrada.</Text>
            </View>
          ) : (
            <>
              {isDesktop ? (
                <AttendanceTable subjects={tracked} />
              ) : (
                <View className="-mx-2 flex-row flex-wrap">
                  {tracked.map((item) => (
                    <View key={item.subject.code} style={{ width: cellWidth }} className="mb-4 px-2">
                      <AttendanceCard subjectData={item} />
                    </View>
                  ))}
                </View>
              )}
              <InactiveSubjects subjects={inactive} />
            </>
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
}
