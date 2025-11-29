import {
  ScrollView,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStudent } from '@/hooks/useStudent';
import { useActivities } from '@/hooks/useActivities';
import { NewsCarousel } from '@/components/dashboard/NewsCarousel';
import { StatsRow } from '@/components/dashboard/StatsRow';
import { Timeline } from '@/components/dashboard/Timeline';
import { HeaderRight } from '@/components/HeaderRight';
import { CalendarWidget } from '@/components/dashboard/CalendarWidget';

import { useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';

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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView
        className="flex-1 px-4 pt-2"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
        }>
        {/* Header */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-base text-muted-foreground">Bem-vindo de volta,</Text>
                <Text className="mt-1 text-3xl font-bold tracking-tight text-foreground">
                  {firstName}
                </Text>
              </View>
              <HeaderRight />
            </View>
          </CardContent>
        </Card>


        {/* News Carousel */}
        <NewsCarousel />

        {/* Stats Row */}
        <StatsRow student={student} />
        {/* Calendar Widget */}
        <CalendarWidget />

        {/* Timeline */}
        <Timeline activities={activities} />

        {/* Bottom Spacing */}
        <View className="h-6" />
      </ScrollView>
    </SafeAreaView>
  );
}
