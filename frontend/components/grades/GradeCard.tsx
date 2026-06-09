import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { GraduationCap, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';
import { subjectAverage, gradeStatus, gradePresentation } from '@/lib/academicStatus';

interface GradeCardProps {
  subjectData: SubjectData;
}

export const GradeCard = React.memo(function GradeCard({ subjectData }: GradeCardProps) {
  const router = useRouter();
  const { subject, grades, professor } = subjectData;

  const average = subjectAverage(grades);
  const gradeStyle = gradeStatus(average);
  const hasGrades = average > 0;
  const presentation = gradePresentation(subjectData);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/disciplina/[id]', params: { id: subject.code } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      className="overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm">
      {/* Faixa de status no topo */}
      <View
        className="h-1"
        style={{ backgroundColor: gradeStyle.colorHex }}
      />

      <View className="p-5">
        {/* Header compacto: ícone + nome/professor + média */}
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <GraduationCap size={18} color="#B20000" />
          </View>

          <View className="flex-1 pr-2">
            <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
              {subject.name}
            </Text>
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {professor}
            </Text>
          </View>

          {hasGrades && (
            <View className={`items-center rounded-lg px-2.5 py-1 ${gradeStyle.bgClass}`}>
              <Text className={`text-base font-bold ${gradeStyle.textClass}`}>
                {average.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        {/* Grid de avaliações: só mostra as lançadas */}
        <View className="mt-3 flex-row flex-wrap gap-1.5">
          {Object.entries(grades)
            .filter(([_, v]) => v !== null)
            .map(([key, value]: [string, any]) => (
              <View key={key} className="items-center rounded-lg border border-border/20 bg-muted/40 px-3 py-1.5">
                <Text className="text-[10px] font-bold uppercase text-muted-foreground">{key}</Text>
                <Text className={`mt-0.5 text-sm font-bold ${gradeStatus(value).textClass}`}>
                  {value.toFixed(1)}
                </Text>
              </View>
            ))}
          {Object.values(grades).every((v) => v === null) && (
            <Text className="text-xs text-muted-foreground">Sem notas lançadas</Text>
          )}
        </View>

        {/* Footer: situação + navegação */}
        <View className="mt-3 flex-row items-center justify-between border-t border-border/20 pt-3">
          <View className={`rounded-full px-2 py-0.5 ${presentation.bgClass}`}>
            <Text className={`text-[10px] font-bold ${presentation.textClass}`}>
              {presentation.label}
            </Text>
          </View>
          <ChevronRight size={16} color="#9ca3af" />
        </View>
      </View>
    </Pressable>
  );
});
