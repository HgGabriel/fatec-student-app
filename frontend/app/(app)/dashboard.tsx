import { ScrollView, View, Text, Animated, ActivityIndicator } from 'react-native';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, TrendingUp, Calendar, Sparkles, AlertCircle } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { useStudent } from '@/hooks/useStudent';
import { useActivities } from '@/hooks/useActivities';

export default function DashboardScreen() {
  const { student, loading: studentLoading, error: studentError, refetch: refetchStudent } = useStudent();
  const { activities, loading: activitiesLoading, error: activitiesError, refetch: refetchActivities } = useActivities();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (student && !studentLoading) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [student, studentLoading]);

  // Loading state
  if (studentLoading || activitiesLoading) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text className="text-muted-foreground mt-4">Carregando seus dados...</Text>
      </View>
    );
  }

  // Error state
  if (studentError || activitiesError) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <View className="items-center">
          <View className="bg-destructive/10 p-4 rounded-full mb-4">
            <AlertCircle color="#ef4444" size={48} />
          </View>
          <Text className="text-xl font-bold text-foreground mb-2">Ops! Algo deu errado</Text>
          <Text className="text-muted-foreground text-center mb-6">
            {studentError?.message || activitiesError?.message || 'Não foi possível carregar seus dados'}
          </Text>
          <Button 
            onPress={() => {
              if (studentError) refetchStudent();
              if (activitiesError) refetchActivities();
            }}
            className="px-8"
          >
            <Text className="text-primary-foreground font-semibold">Tentar Novamente</Text>
          </Button>
        </View>
      </View>
    );
  }

  // No data state
  if (!student) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <Text className="text-muted-foreground">Nenhum dado disponível</Text>
      </View>
    );
  }

  const firstName = student.name.split(' ')[0];
  const totalSubjects = student.totalSubjects;
  const averageGrade = student.averageGrade.toFixed(1);
  const attendanceRate = student.attendanceRate.toFixed(0);
  const totalAbsences = student.totalAbsences;
  const upcomingActivities = activities.slice(0, 4);

  const StatCard = ({ icon: Icon, label, value, subtitle, color }: any) => {
    return (
      <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
        <Card className="bg-card/80 backdrop-blur-xl border-border/50 shadow-lg shadow-black/20">
          <CardHeader className="pb-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-muted-foreground">{label}</Text>
              <View className={cn('p-2 rounded-xl', color)}>
                <Icon color="#ffffff" size={20} />
              </View>
            </View>
          </CardHeader>
          <CardContent>
            <Text className="text-3xl font-bold text-foreground">{value}</Text>
            <Text className="text-xs text-muted-foreground mt-1">{subtitle}</Text>
          </CardContent>
        </Card>
      </Animated.View>
    );
  };

  return (
    <ScrollView className="flex-1 bg-background" showsVerticalScrollIndicator={false}>
      <View className="p-6 gap-4 space-y-8">
        {/* Saudação com brilho sutil */}
        <Animated.View style={{ opacity: fadeAnim }} className="space-y-1">
          <Text className="text-4xl font-bold text-foreground tracking-tight">
            Olá, {firstName} <Text className="text-primary">✨</Text>
          </Text>
          <Text className="text-lg text-muted-foreground">
            Seu progresso acadêmico em tempo real.
          </Text>
        </Animated.View>

        {/* Stats Grid */}
        <View className="flex-row flex-wrap justify-between gap-3">
          <View className="w-[48%]">
            <StatCard
              icon={BookOpen}
              label="Disciplinas"
              value={totalSubjects}
              subtitle="em andamento"
              color="bg-gradient-to-br from-indigo-500 to-indigo-600"
            />
          </View>

          <View className="w-[48%]">
            <StatCard
              icon={TrendingUp}
              label="Média Geral"
              value={averageGrade}
              subtitle="dentro do esperado"
              color="bg-gradient-to-br from-emerald-500 to-emerald-600"
            />
          </View>

          <View className="w-[48%]">
            <StatCard
              icon={Users}
              label="Frequência"
              value={`${attendanceRate}%`}
              subtitle={`${totalAbsences} ${totalAbsences === 1 ? 'falta' : 'faltas'}`}
              color="bg-gradient-to-br from-blue-500 to-blue-600"
            />
          </View>

          <View className="w-[48%]">
            <StatCard
              icon={Calendar}
              label="Progresso"
              value={`${student.courseProgress}%`}
              subtitle="do curso concluído"
              color="bg-gradient-to-br from-purple-500 to-purple-600"
            />
          </View>
        </View>

        {/* Próximas Atividades */}
        <Card className="bg-card/90 backdrop-blur-xl border-border/50 shadow-xl shadow-black/20">
          <CardHeader>
            <View className="flex-row items-center gap-2">
              <Sparkles color="#eab308" size={20} />
              <CardTitle className="text-xl">Próximas Atividades</CardTitle>
            </View>
            <CardDescription>
              Fique por dentro das suas entregas e provas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingActivities.map((activity, index) => {
              const isExam = activity.type === 'exam';
              return (
                <Animated.View
                  key={activity.id}
                  style={{
                    opacity: fadeAnim,
                    transform: [{
                      translateX: fadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [50 * (index + 1), 0],
                      }),
                    }],
                  }}
                  className="flex-row items-center p-3 -mx-3 rounded-xl bg-muted/30 backdrop-blur-sm"
                >
                  {/* Data */}
                  <View className="w-14 h-14 bg-primary/10 rounded-xl justify-center items-center mr-4 border border-primary/20">
                    <Text className="text-lg font-bold text-primary">
                      {new Date(activity.date).getDate()}
                    </Text>
                    <Text className="text-xs text-primary/80 -mt-1">
                      {new Date(activity.date).toLocaleString('pt-BR', { month: 'short' }).replace('.', '')}
                    </Text>
                  </View>

                  {/* Conteúdo */}
                  <View className="flex-1 mr-3">
                    <Text className="font-semibold text-foreground" numberOfLines={1}>
                      {activity.title}
                    </Text>
                    <Text className="text-sm text-muted-foreground">{activity.subject}</Text>
                  </View>

                  {/* Badge com glow */}
                  <Badge
                    variant={isExam ? 'destructive' : 'default'}
                    className={cn(
                      'border border-white/20 shadow-sm',
                      isExam ? 'shadow-red-500/20' : 'shadow-primary/20'
                    )}
                  >
                    <Text className="text-white font-bold text-xs">
                      {isExam ? 'Prova' : 'Trabalho'}
                    </Text>
                  </Badge>
                </Animated.View>
              );
            })}
          </CardContent>
        </Card>
      </View>
    </ScrollView>
  );
}

// Helper para cn com gradientes
const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');