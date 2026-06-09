import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, AlertTriangle, Clock, BookOpen, CheckCircle2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

import { useTopBar } from '@/lib/topBarContext';
import { useStudyPlan } from '@/hooks/useStudyPlans';
import { colors } from '@/lib/colors';

export default function PlanoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const { studyPlan, loading, error } = useStudyPlan(id);

  useTopBar({ title: 'Plano de estudos', subtitle: 'Recuperação acadêmica', isNested: true });

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors[colorScheme ?? 'light'].primary} />
      </View>
    );
  }

  if (error || !studyPlan) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <AlertCircle className="mb-4" size={48} color="#ef4444" />
        <Text className="mb-2 text-xl font-bold text-foreground">Plano não encontrado</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error?.message || 'Não foi possível carregar este plano.'}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-3 active:opacity-70">
          <Text className="font-bold text-white">Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const isCritical = studyPlan.status === 'CRITICO';
  const isOk = studyPlan.status === 'OK';
  const { snapshot } = studyPlan;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 24, paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}>
      {/* Cabeçalho: disciplina + status */}
      <View className="mb-5 rounded-2xl border border-border/50 bg-card p-5">
        <View className="mb-3 flex-row items-center gap-3">
          <View
            className={`h-12 w-12 items-center justify-center rounded-full ${
              isCritical ? 'bg-red-100' : isOk ? 'bg-green-100' : 'bg-amber-100'
            }`}>
            {isCritical ? (
              <AlertCircle size={24} color="#dc2626" />
            ) : isOk ? (
              <CheckCircle2 size={24} color="#15803d" />
            ) : (
              <AlertTriangle size={24} color="#d97706" />
            )}
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-foreground" numberOfLines={2}>
              {studyPlan.subject?.nome ?? 'Disciplina'}
            </Text>
            <Text className="text-sm text-muted-foreground">{studyPlan.subject?.codigo}</Text>
          </View>
        </View>
        <Text className="text-base text-foreground">{studyPlan.diagnostico}</Text>
      </View>

      {/* Snapshot de desempenho */}
      <View className="mb-5 flex-row gap-3">
        <View className="flex-1 rounded-2xl border border-border/50 bg-card p-4">
          <Text className="mb-1 text-xs font-medium text-muted-foreground">Média</Text>
          <Text className="text-2xl font-bold text-foreground">
            {snapshot.media.toFixed(1)}
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-border/50 bg-card p-4">
          <Text className="mb-1 text-xs font-medium text-muted-foreground">Frequência</Text>
          <Text className="text-2xl font-bold text-foreground">
            {snapshot.frequencia.toFixed(0)}%
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-border/50 bg-card p-4">
          <Text className="mb-1 text-xs font-medium text-muted-foreground">Faltas</Text>
          <Text className="text-2xl font-bold text-foreground">
            {snapshot.faltas}/{snapshot.aulasTotais}
          </Text>
        </View>
      </View>

      {/* Carga horária sugerida */}
      <View className="mb-5 flex-row items-center gap-3 rounded-2xl border border-border/50 bg-card p-4">
        <Clock size={20} color={colors[colorScheme ?? 'light'].primary} />
        <Text className="text-base text-foreground">
          <Text className="font-bold">{studyPlan.cargaHoraria}h</Text> de estudo por semana
        </Text>
      </View>

      {/* Tópicos */}
      {studyPlan.topicos.length > 0 && (
        <View className="mb-5">
          <View className="mb-3 flex-row items-center gap-2">
            <BookOpen size={18} color={colors[colorScheme ?? 'light'].foreground} />
            <Text className="text-base font-bold text-foreground">Tópicos para revisar</Text>
          </View>
          <View className="gap-2">
            {studyPlan.topicos.map((topico, i) => (
              <View
                key={i}
                className="flex-row items-center gap-3 rounded-xl border border-border/50 bg-card px-4 py-3">
                <View className="h-1.5 w-1.5 rounded-full bg-primary" />
                <Text className="flex-1 text-sm text-foreground">{topico}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Ações */}
      {studyPlan.acoes.length > 0 && (
        <View>
          <View className="mb-3 flex-row items-center gap-2">
            <CheckCircle2 size={18} color={colors[colorScheme ?? 'light'].foreground} />
            <Text className="text-base font-bold text-foreground">Plano de ação</Text>
          </View>
          <View className="gap-2">
            {studyPlan.acoes.map((acao, i) => (
              <View
                key={i}
                className="flex-row items-center justify-between gap-3 rounded-xl border border-border/50 bg-card px-4 py-3">
                <Text className="flex-1 text-sm text-foreground">{acao.descricao}</Text>
                <View className="rounded-full bg-muted px-2 py-0.5">
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {acao.prazoDias}d
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}
