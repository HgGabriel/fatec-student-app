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
  return (
    <View className="mb-6 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
      <Text className="mb-4 text-center text-lg font-bold text-foreground">Resumo Acadêmico</Text>

      <View className="flex-row justify-between gap-3">
        {/* Disciplinas */}
        <View className="flex-1 items-center rounded-2xl border border-blue-100 bg-blue-50 p-3">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-blue-100">
            <BookOpen size={16} color="#2563eb" />
          </View>
          <Text className="mb-0.5 text-center text-[10px] font-bold uppercase text-blue-600">
            Cursando
          </Text>
          <Text className="text-xl font-bold text-blue-900">{totalSubjects}</Text>
        </View>

        {/* Média */}
        <View className="flex-1 items-center rounded-2xl border border-green-100 bg-green-50 p-3">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-green-100">
            <Star size={16} color="#16a34a" />
          </View>
          <Text className="mb-0.5 text-center text-[10px] font-bold uppercase text-green-600">
            Média Geral
          </Text>
          <Text className="text-xl font-bold text-green-900">{averageGrade.toFixed(1)}</Text>
        </View>

        {/* Presença */}
        <View className="flex-1 items-center rounded-2xl border border-amber-100 bg-amber-50 p-3">
          <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-amber-100">
            <CheckCircle size={16} color="#d97706" />
          </View>
          <Text className="mb-0.5 text-center text-[10px] font-bold uppercase text-amber-600">
            Presença
          </Text>
          <Text className="text-xl font-bold text-amber-900">{attendanceRate}%</Text>
        </View>
      </View>
    </View>
  );
}
