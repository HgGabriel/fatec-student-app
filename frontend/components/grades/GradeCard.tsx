import { View, Text, Pressable } from 'react-native';
import { GraduationCap, FileText, ChevronDown, ChevronUp } from 'lucide-react-native';
import { SubjectData } from '@/types/student';
import { useState } from 'react';

interface GradeCardProps {
  subjectData: SubjectData;
}

export function GradeCard({ subjectData }: GradeCardProps) {
  const [expanded, setExpanded] = useState(true);
  const { subject, grades, professor } = subjectData;

  // Calculate average if not provided (though backend usually provides it)
  // For now, we'll use a placeholder or calculate it if needed.
  // Assuming the backend provides 'averageGrade' on the student object, but here we have SubjectData.
  // Let's calculate a simple average based on available grades for display if needed,
  // or just show the grades. The design shows a "Média" badge.
  // Let's assume we want to show the average of the grades present.

  const gradeValues = Object.values(grades).filter((g) => g !== null) as number[];
  const currentAverage =
    gradeValues.length > 0 ? gradeValues.reduce((a, b) => a + b, 0) / gradeValues.length : 0;

  const isPassing = currentAverage >= 6.0;
  const averageColor = isPassing ? 'bg-emerald-500' : 'bg-red-500';
  const averageShadow = isPassing ? 'shadow-emerald-500/30' : 'shadow-red-500/30';

  const GradeItem = ({ label, value }: { label: string; value: number | null }) => {
    if (value === null) return null;

    // Progress bar color
    let progressColor = 'bg-red-500';
    if (value >= 6) progressColor = 'bg-emerald-500';
    else if (value >= 4) progressColor = 'bg-amber-500';

    return (
      <View className="mb-4 flex-row items-center last:mb-0">
        {/* Icon */}
        <View
          className={`mr-3 h-8 w-8 items-center justify-center rounded-lg ${value >= 6 ? 'bg-emerald-100' : 'bg-red-100'}`}>
          <FileText size={16} color={value >= 6 ? '#10b981' : '#ef4444'} />
        </View>

        {/* Label & Progress */}
        <View className="mr-4 flex-1">
          <Text className="mb-1.5 font-bold text-foreground">{label}</Text>
          <View className="h-2 overflow-hidden rounded-full bg-muted">
            <View
              className={`h-full rounded-full ${progressColor}`}
              style={{ width: `${(value / 10) * 100}%` }}
            />
          </View>
        </View>

        {/* Value */}
        <Text className="w-10 text-right text-lg font-bold text-foreground">
          {value.toFixed(1)}
        </Text>
      </View>
    );
  };

  return (
    <View className="mb-4 flex-row overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm">
      {/* Status Stripe */}
      <View className={`h-full w-[5px] ${isPassing ? 'bg-emerald-500' : 'bg-red-500'}`} />

      <View className="flex-1 p-5">
        {/* Header */}
        <Pressable
          onPress={() => setExpanded(!expanded)}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="mb-2 min-h-[44px] flex-row items-start justify-between">
          <View className="mr-2 flex-1">
            <View className="mb-1 flex-row items-center gap-2">
              <View className="bg-primary/10 p-1.5">
                <GraduationCap size={16} color="#B20000" />
              </View>
              <Text className="flex-1 text-lg font-bold text-foreground" numberOfLines={1}>
                {subject.name}
              </Text>
            </View>
            <Text className="ml-9 text-sm text-muted-foreground">{professor}</Text>
          </View>

          {/* Average Badge */}
          <View className={`px-3 py-1.5 rounded-xl border border-white/20 shadow-sm ${averageColor} ${averageShadow}`}>
            <Text className="text-xs font-bold text-white">Média: {currentAverage.toFixed(1)}</Text>
          </View>
        </Pressable>

        {/* Expandable Content */}
        {expanded && (
          <View className="mt-6 gap-2 border-t border-border/40 pt-2">
            <GradeItem label="P1" value={grades.P1} />
            <GradeItem label="P2" value={grades.P2} />
            <GradeItem label="Trabalhos" value={grades.T} />
            <GradeItem label="P3" value={grades.P3} />
          </View>
        )}

        {/* Expand/Collapse Indicator */}
        <Pressable
          onPress={() => setExpanded(!expanded)}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="-mb-6 mt-2 min-h-[44px] items-center pt-2">
          {expanded ? (
            <ChevronUp size={20} className="text-muted-foreground/50" />
          ) : (
            <ChevronDown size={20} className="text-muted-foreground/50" />
          )}
        </Pressable>
      </View>
    </View>
  );
}
