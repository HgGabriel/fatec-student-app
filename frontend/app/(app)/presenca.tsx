import { ScrollView, View, Text, ActivityIndicator } from 'react-native';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/hooks/useStudent';
import { ShieldCheck, ShieldAlert, AlertTriangle, AlertCircle } from 'lucide-react-native';

export default function PresencaScreen() {
  const { student, loading, error, refetch } = useStudent();

  // Loading state
  if (loading) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text className="text-muted-foreground mt-4">Carregando dados de frequência...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <View className="items-center">
          <View className="bg-destructive/10 p-4 rounded-full mb-4">
            <AlertCircle color="#ef4444" size={48} />
          </View>
          <Text className="text-xl font-bold text-foreground mb-2">Ops! Algo deu errado</Text>
          <Text className="text-muted-foreground text-center mb-6">
            {error.message || 'Não foi possível carregar seus dados de frequência'}
          </Text>
          <Button 
            onPress={refetch}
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

  return (
    <ScrollView className="flex-1 bg-background">
      <View className="p-6 gap-4 space-y-6">
        {/* Cabeçalho da Página */}
        <View className="mb-2">
          <Text className="text-3xl font-bold text-foreground">Presença</Text>
          <Text className="text-lg text-muted-foreground">
            Acompanhe sua frequência em cada disciplina
          </Text>
        </View>

        {/* Lista de Cards de Presença */}
        {student.subjects.map((subject) => {
          const attendanceRate = ((subject.attendance.totalClasses - subject.attendance.absences) / subject.attendance.totalClasses) * 100;
          const status = attendanceRate >= 75 ? 'safe' : attendanceRate >= 70 ? 'warning' : 'danger';
          const presences = subject.attendance.totalClasses - subject.attendance.absences;

          // Define a cor baseada no status para reutilização
          const statusColor = status === 'safe' ? 'text-green-600 dark:text-green-500' : status === 'warning' ? 'text-yellow-600 dark:text-yellow-500' : 'text-red-600 dark:text-red-500';
          const statusBgColor = status === 'safe' ? 'bg-green-500' : status === 'warning' ? 'bg-yellow-500' : 'bg-red-500';

          return (
            <Card key={subject.subject.code}>
              <CardHeader>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-2">
                    <CardTitle className="leading-tight">{subject.subject.name}</CardTitle>
                    <Text className="text-sm text-muted-foreground mt-1">
                      {subject.professor}
                    </Text>
                  </View>
                  <Badge
                    variant={
                      status === 'safe' ? 'default' : status === 'warning' ? 'secondary' : 'destructive'
                    }
                    className="flex-row items-center gap-1"
                  >
                    {status === 'safe' && <ShieldCheck className="w-3 h-3 text-white" />}
                    {status === 'warning' && <ShieldAlert className="w-3 h-3 text-white" />}
                    {status === 'danger' && <AlertTriangle className="w-3 h-3 text-white" />}
                    <Text className="text-white font-bold">
                      {attendanceRate.toFixed(0)}%
                    </Text>
                  </Badge>
                </View>
              </CardHeader>
              <CardContent>
                {/* Barra de Progresso com cor dinâmica */}
                <Progress value={attendanceRate} className="h-3" indicatorClassName={statusBgColor} />
                
                {/* Resumo Numérico */}
                <View className="flex-row justify-between items-center mt-4">
                  <Text className="text-base text-muted-foreground">
                    Presente em <Text className="font-bold text-foreground">{presences}</Text> de <Text className="font-bold text-foreground">{subject.attendance.totalClasses}</Text> aulas
                  </Text>
                  <View className="items-end">
                    <Text className="text-2xl font-bold text-destructive">{subject.attendance.absences}</Text>
                    <Text className="text-xs text-muted-foreground -mt-1">Faltas</Text>
                  </View>
                </View>

                {/* Mensagem de Status Condicional */}
                {(status === 'warning' || status === 'danger') && (
                  <>
                    <Separator className="my-4" />
                    <View className={`flex-row items-center p-3 rounded-lg ${status === 'warning' ? 'bg-yellow-500/10' : 'bg-red-500/10'}`}>
                      {status === 'warning' ? <ShieldAlert className="w-5 h-5 text-yellow-600" /> : <AlertTriangle className="w-5 h-5 text-red-600" />}
                      <Text className={`ml-2 text-sm font-medium flex-1 ${status === 'warning' ? 'text-yellow-800 dark:text-yellow-500' : 'text-red-800 dark:text-red-500'}`}>
                        {status === 'warning' ? 'Sua frequência está próxima do limite mínimo de 75%.' : 'Frequência abaixo de 75%. Risco de reprovação por falta!'}
                      </Text>
                    </View>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </View>
    </ScrollView>
  );
}