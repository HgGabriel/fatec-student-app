import { View, Text } from 'react-native';
import { BookOpen, Star, CheckCircle } from 'lucide-react-native';

interface AcademicSummaryProps {
  totalSubjects: number;
  averageGrade: number;
  attendanceRate: number;
}

export function AcademicSummary({
  totalSubjects,
  averageGrade,
  attendanceRate,
}: AcademicSummaryProps) {
  const isAttendanceLow = attendanceRate < 75;
  const isGradeLow = averageGrade < 6.0;

  return (
    <View className="rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
      <Text className="mb-5 text-lg font-bold text-foreground">Resumo Acadêmico</Text>

      <View className="flex-row gap-3">
        {/* Disciplinas */}
        <View className="flex-1 items-center rounded-2xl bg-muted/30 p-4 border border-border/10">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-blue-100/60 dark:bg-blue-900/20">
            <BookOpen size={16} color="#2563eb" />
          </View>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Cursando
          </Text>
          <Text className="mt-1 text-2xl font-bold text-foreground">{totalSubjects}</Text>
        </View>

        {/* Média */}
        <View className="flex-1 items-center rounded-2xl bg-muted/30 p-4 border border-border/10">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-green-100/60 dark:bg-green-900/20">
            <Star size={16} color="#16a34a" />
          </View>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Média Geral
          </Text>
          <Text className={`mt-1 text-2xl font-bold ${isGradeLow ? 'text-destructive' : 'text-foreground'}`}>
            {averageGrade.toFixed(1)}
          </Text>
        </View>

        {/* Presença */}
        <View className="flex-1 items-center rounded-2xl bg-muted/30 p-4 border border-border/10">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-amber-100/60 dark:bg-amber-900/20">
            <CheckCircle size={16} color="#d97706" />
          </View>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Presença
          </Text>
          <Text className={`mt-1 text-2xl font-bold ${isAttendanceLow ? 'text-destructive' : 'text-foreground'}`}>
            {attendanceRate}%
          </Text>
        </View>
      </View>
    </View>
  );
}
