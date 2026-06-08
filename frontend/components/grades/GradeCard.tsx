import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { GraduationCap, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';
import { subjectAverage, gradeStatus, gradePresentation } from '@/lib/academicStatus';

interface GradeCardProps {
  subjectData: SubjectData;
}

/** Célula de nota individual (P1/P2/T/P3), tingida pelo próprio status. */
function GradeCell({ label, value }: { label: string; value: number | null }) {
  const cellStyle = value === null ? null : gradeStatus(value);
  return (
    <View className="flex-1 items-center rounded-xl border border-border/10 bg-muted/30 px-1 py-2">
      <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </Text>
      <Text
        className={`mt-1 text-base font-bold ${cellStyle ? cellStyle.textClass : 'text-muted-foreground/40'}`}>
        {value === null ? '—' : value.toFixed(1)}
      </Text>
    </View>
  );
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
      className="flex-row overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm">
      {/* Faixa de status (cor do StatusStyle) */}
      <View className="w-1.5" style={{ backgroundColor: gradeStyle.colorHex }} />

      <View className="flex-1 p-5">
        {/* Header: ícone + nome/professor + pill de média */}
        <View className="flex-row items-start gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <GraduationCap size={18} color="#B20000" />
          </View>

          <View className="flex-1">
            <Text className="text-base font-bold leading-tight text-foreground" numberOfLines={2}>
              {subject.name}
            </Text>
            <Text className="mt-0.5 text-sm text-muted-foreground" numberOfLines={1}>
              {professor}
            </Text>
          </View>

          <View className={`items-center rounded-xl px-3 py-1.5 ${gradeStyle.bgClass}`}>
            <Text className={`text-lg font-bold ${gradeStyle.textClass}`}>
              {hasGrades ? average.toFixed(1) : '--'}
            </Text>
            <Text className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Média
            </Text>
          </View>
        </View>

        {/* Grade de notas */}
        <View className="mt-4 flex-row gap-2">
          <GradeCell label="P1" value={grades.P1} />
          <GradeCell label="P2" value={grades.P2} />
          <GradeCell label="T" value={grades.T} />
          <GradeCell label="P3" value={grades.P3} />
        </View>

        {/* Footer: situação + chamada para o detalhe */}
        <View className="mt-4 flex-row items-center justify-between border-t border-border/40 pt-3">
          <View className={`rounded-full px-2.5 py-1 ${presentation.bgClass}`}>
            <Text className={`text-[11px] font-bold ${presentation.textClass}`}>
              {presentation.label}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Text className="text-xs font-medium text-muted-foreground">Detalhes</Text>
            <ChevronRight size={16} color="#9ca3af" />
          </View>
        </View>
      </View>
    </Pressable>
  );
});
