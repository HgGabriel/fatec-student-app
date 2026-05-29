import {
  View,
  Text,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { AlertCircle } from 'lucide-react-native';
import { useStudent } from '@/hooks/useStudent';
import { SubjectListItem } from '@/components/disciplina/SubjectListItem';
import { useTopBar, useTopBarScrollHandler } from '@/lib/topBarContext';
import Animated from 'react-native-reanimated';
import { useCallback } from 'react';
import { useRouter } from 'expo-router';

export default function DisciplinasScreen() {
  const { student, loading, error, refetch } = useStudent();
  const router = useRouter();

  useTopBar({ title: 'Disciplinas', subtitle: 'Matriculadas neste semestre' });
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
        <AlertCircle className="mb-4 text-destructive" size={48} color="#ef4444" />
        <Text className="mb-2 text-xl font-bold text-foreground">Erro ao carregar disciplinas</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error.message || 'Não foi possível carregar as disciplinas.'}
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
        estimatedItemSize={120}
        keyExtractor={(item) => item.subject.code}
        renderItem={({ item }: { item: any }) => (
          <SubjectListItem
            subject={item}
            onPress={() =>
              router.push({ pathname: '/disciplina/[id]', params: { id: item.subject.code } })
            }
          />
        )}
        contentContainerStyle={{ padding: 24, paddingBottom: 100, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        renderScrollComponent={(props) => <Animated.ScrollView {...props} />}
        onScroll={scrollHandler}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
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
