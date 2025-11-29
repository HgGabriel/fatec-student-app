import { View, Text, ScrollView } from 'react-native';
import { BookOpen, TrendingUp, Users, Award } from 'lucide-react-native';

interface StatsRowProps {
  student: {
    totalSubjects: number;
    averageGrade: number;
    attendanceRate: number;
    totalAbsences: number;
    courseProgress: number;
  };
}

export function StatsRow({ student }: StatsRowProps) {
  const stats = [
    {
      id: 'progress',
      label: 'Progresso',
      value: `${student.courseProgress}%`,
      subtext: 'Concluído',
      icon: Award,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-100',
    },
    {
      id: 'grade',
      label: 'Média Geral',
      value: student.averageGrade.toFixed(1),
      subtext: 'Bom desempenho',
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
    {
      id: 'attendance',
      label: 'Frequência',
      value: `${student.attendanceRate.toFixed(0)}%`,
      subtext: `${student.totalAbsences} faltas`,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      id: 'subjects',
      label: 'Disciplinas',
      value: student.totalSubjects,
      subtext: 'Em curso',
      icon: BookOpen,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
      border: 'border-indigo-100',
    },
  ];

  return (
    <View className="mb-8">
      <Text className="mb-3 px-6 text-lg font-bold text-foreground">Visão Geral</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingVertical: 12}}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <View
              key={stat.id}
              className={`-3xl w-36 border p-4 ${stat.bg} ${stat.border} aspect-square shadow-[2px_2px_4px_2px_rgba(0,0,0,0.9)] justify-between`}>
              <View className="flex-row items-start justify-between">
                <View className="rounded-full bg-white p-2 shadow-sm">
                  <Icon size={20} className={stat.color} color="currentColor" />
                </View>
              </View>

              <View>
                <Text className={`text-3xl font-bold tracking-tight ${stat.color} mb-1`}>
                  {stat.value}
                </Text>
                <Text className="text-sm font-semibold text-foreground/80">{stat.label}</Text>
                <Text className="mt-0.5 text-xs text-muted-foreground">{stat.subtext}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
