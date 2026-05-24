import {
  ScrollView,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStudent } from '@/hooks/useStudent';
import { useActivities } from '@/hooks/useActivities';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { NewsCarousel } from '@/components/dashboard/NewsCarousel';
import { StatsRow } from '@/components/dashboard/StatsRow';
import { Timeline } from '@/components/dashboard/Timeline';
import { HeaderRight } from '@/components/HeaderRight';
import { CalendarWidget } from '@/components/dashboard/CalendarWidget';

import { useCallback, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import {
  isBiometricAvailable,
  isEnabled,
  isOffered,
  setOffered,
  setEnabled,
  authenticate,
} from '@/lib/biometric';

export default function DashboardScreen() {
  const { isConnected } = useNetworkStatus();

  useEffect(() => {
    const checkBiometricPrompt = async () => {
      try {
        const available = await isBiometricAvailable();
        const enabled = await isEnabled();
        const offered = await isOffered();

        if (available && !enabled && !offered) {
          Alert.alert(
            'Ativar Biometria',
            'Deseja habilitar a autenticação por biometria (digital/Face ID) para acessar o aplicativo de forma mais rápida nas próximas vezes?',
            [
              {
                text: 'Agora não',
                style: 'cancel',
                onPress: async () => {
                  await setOffered(true);
                },
              },
              {
                text: 'Ativar',
                onPress: async () => {
                  await setOffered(true);
                  const { success } = await authenticate('Confirme sua biometria para ativar');
                  if (success) {
                    await setEnabled(true);
                    Alert.alert('Sucesso', 'Autenticação biométrica ativada!');
                  } else {
                    Alert.alert('Erro', 'Falha ao autenticar a biometria.');
                  }
                },
              },
            ]
          );
        }
      } catch (err) {
        console.error('Error checking biometric onboarding:', err);
      }
    };

    // Delay a bit to let student data load and screen render smoothly
    const timer = setTimeout(() => {
      checkBiometricPrompt();
    }, 1500);

    return () => clearTimeout(timer);
  }, []);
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
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
        }>
        <View className="mx-auto w-full max-w-7xl">
          {isConnected === false && (
            <View className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 flex-row items-center justify-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <Text className="text-sm font-medium text-amber-700">
                Você está offline. Exibindo dados em cache.
              </Text>
            </View>
          )}
          {/* Header */}
          <Card className="mb-4 shadow-sm border border-border/40">
            <CardContent className="p-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-base font-normal text-muted-foreground/80">Bem-vindo de volta,</Text>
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

          <View className="flex-row flex-wrap md:flex-nowrap md:gap-6 mt-2">
            <View className="w-full md:w-2/3">
              {/* Stats Row */}
              <StatsRow student={student} />
              {/* Timeline */}
              <Timeline activities={activities} />
            </View>
            <View className="w-full md:w-1/3">
              {/* Calendar Widget */}
              <CalendarWidget />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
