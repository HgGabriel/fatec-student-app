import { View, Text, ActivityIndicator, RefreshControl, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Bell, AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useTopBar, useTopBarScrollCallback } from '@/lib/topBarContext';
import { useStudyPlans } from '@/hooks/useStudyPlans';
import { StudyPlan } from '@/types/studyPlan';
import { colors } from '@/lib/colors';

function statusLabel(status: StudyPlan['status']): string {
  if (status === 'CRITICO') return 'Crítico';
  if (status === 'ATENCAO') return 'Atenção';
  return 'Bom';
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function StudyPlanItem({ item, onPress }: { item: StudyPlan; onPress: () => void }) {
  const isCritical = item.status === 'CRITICO';
  const isOk = item.status === 'OK';
  const unread = item.lidoEm === null;

  return (
    <Pressable
      onPress={onPress}
      className="mb-3 flex-row gap-3 rounded-2xl border border-border/50 bg-card p-4 active:opacity-70">
      <View
        className={`h-10 w-10 items-center justify-center rounded-full ${
          isCritical ? 'bg-red-100' : isOk ? 'bg-green-100' : 'bg-amber-100'
        }`}>
        {isCritical ? (
          <AlertCircle size={20} color="#dc2626" />
        ) : isOk ? (
          <CheckCircle2 size={20} color="#15803d" />
        ) : (
          <AlertTriangle size={20} color="#d97706" />
        )}
      </View>

      <View className="flex-1">
        <View className="mb-1 flex-row items-center justify-between">
          <Text className="flex-1 text-base font-semibold text-foreground" numberOfLines={1}>
            {item.subject?.nome ?? 'Disciplina'}
          </Text>
          <Text className="ml-2 text-xs text-muted-foreground">{formatDate(item.createdAt)}</Text>
        </View>

        <Text className="mb-2 text-sm text-muted-foreground" numberOfLines={2}>
          {item.diagnostico}
        </Text>

        <View className="flex-row items-center gap-2">
          <View
            className={`rounded-full px-2 py-0.5 ${isCritical ? 'bg-red-100' : isOk ? 'bg-green-100' : 'bg-amber-100'}`}>
            <Text
              className={`text-xs font-bold ${isCritical ? 'text-red-700' : isOk ? 'text-green-700' : 'text-amber-700'}`}>
              {statusLabel(item.status)}
            </Text>
          </View>
          {unread && <View className="h-2 w-2 rounded-full bg-primary" />}
        </View>
      </View>
    </Pressable>
  );
}

export default function NotificacoesScreen() {
  useTopBar({ title: 'Notificações', subtitle: 'Avisos e atualizações', isNested: true });
  const scrollHandler = useTopBarScrollCallback();
  const { colorScheme } = useColorScheme();
  const router = useRouter();
  const { studyPlans, loading, error, refetch } = useStudyPlans();

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  if (loading && studyPlans.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors[colorScheme ?? 'light'].primary} />
      </View>
    );
  }

  const iconColor = colors[colorScheme ?? 'light'].mutedForeground;

  return (
    <View className="flex-1 bg-background">
      <FlashList
        data={studyPlans}
        estimatedItemSize={110}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <StudyPlanItem
            item={item}
            onPress={() => router.push({ pathname: '/plano/[id]', params: { id: item._id } })}
          />
        )}
        contentContainerStyle={{ padding: 24, paddingBottom: 100, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            colors={[colors[colorScheme ?? 'light'].primary]}
          />
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-8 pt-24">
            <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-muted">
              <Bell size={36} color={iconColor} />
            </View>
            <Text className="mb-2 text-lg font-semibold text-foreground">
              {error ? 'Não foi possível carregar' : 'Sem notificações'}
            </Text>
            <Text className="text-center text-sm text-muted-foreground">
              {error
                ? error.message || 'Tente novamente mais tarde.'
                : 'Quando houver novidades acadêmicas, elas aparecerão aqui.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}
