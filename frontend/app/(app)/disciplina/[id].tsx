import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStudent } from '@/hooks/useStudent';
import { ScheduleCard } from '@/components/disciplina/ScheduleCard';
import {
  BookOpen,
  ChevronLeft,
  Download,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react-native';
import { SubjectData } from '@/types/student';

// --- Local Components ---

function GradeSection({ data }: { data: SubjectData['grades'] }) {
  const grades = [
    { label: 'P1', value: data.P1 },
    { label: 'P2', value: data.P2 },
    { label: 'Trabalho', value: data.T },
    { label: 'P3', value: data.P3 },
  ].filter((g) => g.value !== null);

  const average =
    grades.length > 0
      ? grades.reduce((acc, curr) => acc + (curr.value || 0), 0) / grades.length
      : 0;

  const isPassing = average >= 6;

  return (
    <View className="border border-border/50 bg-card p-5 shadow-sm">
      <View className="mb-6 flex-row items-center justify-between">
        <View>
          <Text className="mb-1 text-sm font-medium text-muted-foreground">Média Atual</Text>
          <Text className={`text-4xl font-bold ${isPassing ? 'text-emerald-600' : 'text-red-600'}`}>
            {average.toFixed(1)}
          </Text>
        </View>
        <View
          className={`h-12 w-12 items-center justify-center rounded-full ${isPassing ? 'bg-emerald-100' : 'bg-red-100'}`}>
          <TrendingUp size={24} color={isPassing ? '#059669' : '#dc2626'} />
        </View>
      </View>

      <View className="gap-3 space-y-4">
        {grades.map((grade, index) => (
          <View key={index} className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-foreground">{grade.label}</Text>
            <View className="flex-row items-center gap-3">
              <View className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                <View
                  className={`h-full rounded-full ${grade.value! >= 6 ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${(grade.value! / 10) * 100}%` }}
                />
              </View>
              <Text className="w-8 text-right font-bold text-foreground">
                {grade.value?.toFixed(1)}
              </Text>
            </View>
          </View>
        ))}
        {grades.length === 0 && (
          <Text className="text-center italic text-muted-foreground">Nenhuma nota lançada</Text>
        )}
      </View>
    </View>
  );
}

function AttendanceSection({ data }: { data: SubjectData['attendance'] }) {
  const { totalClasses, absences } = data;
  const presences = totalClasses - absences;
  const percentage = totalClasses > 0 ? (presences / totalClasses) * 100 : 100;
  const isWarning = percentage < 75;

  return (
    <View className="border border-border/50 bg-card p-5 shadow-sm">
      <View className="mb-6 flex-row items-center justify-between">
        <View>
          <Text className="mb-1 text-sm font-medium text-muted-foreground">Frequência</Text>
          <Text className={`text-4xl font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>
            {percentage.toFixed(0)}%
          </Text>
        </View>
        <View
          className={`h-12 w-12 items-center justify-center rounded-full ${isWarning ? 'bg-red-100' : 'bg-emerald-100'}`}>
          {isWarning ? (
            <AlertTriangle size={24} color="#dc2626" />
          ) : (
            <CheckCircle2 size={24} color="#059669" />
          )}
        </View>
      </View>

      {/* Progress Bar */}
      <View className="mb-6 h-3 overflow-hidden rounded-full bg-muted">
        <View
          className={`h-full rounded-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`}
          style={{ width: `${percentage}%` }}
        />
      </View>

      <View className="flex-row justify-between">
        <View className="flex-1 items-center border-r border-border/50">
          <Text className="text-2xl font-bold text-foreground">{totalClasses}</Text>
          <Text className="text-xs font-bold uppercase text-muted-foreground">Aulas</Text>
        </View>
        <View className="flex-1 items-center border-r border-border/50">
          <Text className="text-2xl font-bold text-emerald-600">{presences}</Text>
          <Text className="text-xs font-bold uppercase text-muted-foreground">Presenças</Text>
        </View>
        <View className="flex-1 items-center">
          <Text className="text-2xl font-bold text-red-600">{absences}</Text>
          <Text className="text-xs font-bold uppercase text-muted-foreground">Faltas</Text>
        </View>
      </View>
    </View>
  );
}

// --- Main Screen ---

export default function SubjectDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { student, loading } = useStudent();

  const subjectData = student?.subjects.find((s) => s.subject.code === id);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#d71921" />
      </View>
    );
  }

  if (!subjectData) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-lg font-bold text-foreground">Disciplina não encontrada</Text>
        <TouchableOpacity onPress={() => router.back()} className="mt-4">
          <Text className="font-bold text-primary">Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleOpenSyllabus = () => {
    Alert.alert('Ementa', 'Visualização da ementa do curso (Mock).');
  };

  const handleOpenMaterials = () => {
    Alert.alert('Materiais', 'Acesso aos materiais de aula (Mock).');
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View className="mb-6 rounded-b-[32px] bg-primary px-6 pb-8 pt-14 shadow-md">
          <TouchableOpacity
            onPress={() => router.back()}
            className="mb-4 h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <ChevronLeft color="white" size={24} />
          </TouchableOpacity>

          <Text className="mb-1 text-2xl font-bold leading-tight text-white">
            {subjectData.subject.name}
          </Text>
          <Text className="text-base text-white/80">{subjectData.professor}</Text>
        </View>

        <View className="gap-2 space-y-6 px-6">
          {/* Quick Actions */}
          <View className="flex-row gap-4">
            <TouchableOpacity
              onPress={handleOpenSyllabus}
              className="flex-1 items-center border border-border/50 bg-card p-4 shadow-sm">
              <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                <BookOpen size={20} color="#2563eb" />
              </View>
              <Text className="font-bold text-foreground">Ementa</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenMaterials}
              className="flex-1 items-center border border-border/50 bg-card p-4 shadow-sm">
              <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                <Download size={20} color="#d97706" />
              </View>
              <Text className="font-bold text-foreground">Materiais</Text>
            </TouchableOpacity>
          </View>

          {/* Schedule */}
          <ScheduleCard />

          {/* Performance */}
          <View>
            <Text className="mb-3 text-xl font-bold text-foreground">Notas</Text>
            <GradeSection data={subjectData.grades} />
          </View>

          {/* Attendance */}
          <View>
            <Text className="mb-3 text-xl font-bold text-foreground">Frequência</Text>
            <AttendanceSection data={subjectData.attendance} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
