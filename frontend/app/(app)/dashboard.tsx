import {
  ScrollView,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';

import { useStudent } from '@/hooks/useStudent';
import { useActivities } from '@/hooks/useActivities';
import { NewsCarousel } from '@/components/dashboard/NewsCarousel';
import { StatsRow } from '@/components/dashboard/StatsRow';
import { Timeline } from '@/components/dashboard/Timeline';

import { useCallback } from 'react';

export default function DashboardScreen() {
  const {
    student,
    loading: studentLoading,
    error: studentError,
    refetch: refetchStudent,
  } = useStudent();
  const {
    activities,
    loading: activitiesLoading,
    error: activitiesError,
    refetch: refetchActivities,
  } = useActivities();

  const onRefresh = useCallback(() => {
    refetchStudent();
    refetchActivities();
  }, [refetchStudent, refetchActivities]);

  const loading = studentLoading || activitiesLoading;
  const error = studentError || activitiesError;

  if (loading && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#d71921" />
      </View>
    );
  }

  if (error && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="mb-2 text-lg font-bold text-foreground">Ops! Algo deu errado</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          Não foi possível carregar seus dados. Verifique sua conexão.
        </Text>
        <TouchableOpacity onPress={onRefresh} className="bg-primary px-6 py-3">
          <Text className="font-bold text-white">Tentar Novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!student) return null;

  const firstName = student.name.split(' ')[0];

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
        }>
        {/* Header */}
        <View className="flex-row items-center justify-between px-6 pb-6 pt-4">
          <View>
            <Text className="text-base text-muted-foreground">Bem-vindo de volta,</Text>
            <Text className="text-3xl font-bold tracking-tight text-foreground">{firstName}</Text>
          </View>
        </View>

        {/* News Carousel */}
        <NewsCarousel />

        {/* Stats Row */}
        <StatsRow student={student} />

        {/* Timeline */}
        <Timeline activities={activities} />

        {/* Bottom Spacing */}
        <View className="h-24" />
      </ScrollView>
    </View>
  );
}
