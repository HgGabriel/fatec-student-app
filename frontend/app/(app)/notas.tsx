import {
  View,
  Text,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { AlertTriangle } from 'lucide-react-native';
import { useStudent } from '@/hooks/useStudent';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { GradeCard } from '@/components/grades/GradeCard';
import { useTopBar, useTopBarScrollHandler } from '@/lib/topBarContext';
import Animated from 'react-native-reanimated';

import { useCallback } from 'react';

export default function NotasScreen() {
  const { isConnected } = useNetworkStatus();
  const { student, loading, error, refetch } = useStudent();

  useTopBar({ title: 'Notas', subtitle: 'Desempenho por disciplina' });
  const scrollHandler = useTopBarScrollHandler();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  if (loading && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#d71921" />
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
        <Pressable onPress={refetch} className="min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-3 active:opacity-70">
          <Text className="font-bold text-white">Tentar Novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <FlashList
        data={student?.subjects || []}
        estimatedItemSize={150}
        keyExtractor={(item) => item.subject.code}
        renderItem={({ item }: { item: any }) => <GradeCard subjectData={item} />}
        contentContainerStyle={{ padding: 24, paddingBottom: 100, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        renderScrollComponent={(props) => <Animated.ScrollView {...props} />}
        onScroll={scrollHandler}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
        }
        ListHeaderComponent={
          isConnected === false ? (
            <View className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 flex-row items-center justify-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <Text className="text-sm font-medium text-amber-700">
                Você está offline. Exibindo notas em cache.
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-10">
            <Text className="text-lg text-muted-foreground">Nenhuma disciplina encontrada.</Text>
          </View>
        }
      />
    </View>
  );
}
