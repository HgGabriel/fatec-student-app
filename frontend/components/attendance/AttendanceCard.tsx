import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { CalendarCheck, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';
import {
  attendancePercent,
  attendanceStatus,
  attendancePresentation,
  attendanceBudgetLabel,
  ATTENDANCE_TRACK_TONE,
  type StatusLevel,
} from '@/lib/academicStatus';
import { ProgressRing } from '@/components/ui/ProgressRing';

interface AttendanceCardProps {
  subjectData: SubjectData;
}

/** Realce do container: estado crítico ganha fundo e borda avermelhados. */
const CONTAINER_BY_LEVEL: Record<StatusLevel, string> = {
  ok: 'border-border/40 bg-card',
  warning: 'border-border/40 bg-card',
  danger: 'border-red-500/40 bg-red-500/5',
};

/** Célula de dado (Presenças / Faltas / Aulas), no mesmo padrão do GradeCell. */
function StatCell({
  label,
  value,
  valueClass = 'text-foreground',
}: {
  label: string;
  value: number;
  valueClass?: string;
}) {
  return (
    <View className="flex-1 items-center rounded-xl border border-border/10 bg-muted/30 px-1 py-2">
      <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </Text>
      <Text className={`mt-1 text-base font-bold ${valueClass}`}>{value}</Text>
    </View>
  );
}

export const AttendanceCard = React.memo(function AttendanceCard({
  subjectData,
}: AttendanceCardProps) {
  const router = useRouter();
  const { subject, professor, attendance } = subjectData;
  const { totalClasses, absences } = attendance;

  const presences = Math.max(0, totalClasses - absences);
  const percent = attendancePercent(attendance);
  const status = attendanceStatus(percent);
  const presentation = attendancePresentation(status.level);
  const budget = attendanceBudgetLabel(attendance);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/disciplina/[id]', params: { id: subject.code } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      className={`flex-row overflow-hidden rounded-2xl border shadow-sm ${CONTAINER_BY_LEVEL[status.level]}`}>
      {/* Faixa de status (cor do StatusStyle) */}
      <View className="w-1.5" style={{ backgroundColor: status.colorHex }} />

      <View className="flex-1 p-5">
        {/* Header: ícone + nome/professor + anel de frequência */}
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <CalendarCheck size={18} color="#B20000" />
          </View>

          <View className="flex-1">
            <Text className="text-base font-bold leading-tight text-foreground" numberOfLines={2}>
              {subject.name}
            </Text>
            <Text className="mt-0.5 text-sm text-muted-foreground" numberOfLines={1}>
              {professor}
            </Text>
          </View>

          <ProgressRing
            percent={percent}
            color={status.colorHex}
            size={56}
            strokeWidth={6}
            trackColor={ATTENDANCE_TRACK_TONE[status.level]}
          />
        </View>

        {/* Células de dados */}
        <View className="mt-4 flex-row gap-2">
          <StatCell label="Presenças" value={presences} />
          <StatCell
            label="Faltas"
            value={absences}
            valueClass={absences > 0 ? status.textClass : 'text-foreground'}
          />
          <StatCell label="Aulas" value={totalClasses} />
        </View>

        {/* Rodapé: situação + orçamento de faltas (info acionável) + chamada ao detalhe */}
        <View className="mt-4 flex-row items-center justify-between border-t border-border/40 pt-3">
          <View className={`rounded-full px-2.5 py-1 ${presentation.bgClass}`}>
            <Text className={`text-[11px] font-bold ${presentation.textClass}`}>
              {presentation.label}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Text className={`text-xs font-medium ${budget.className}`} numberOfLines={1}>
              {budget.label}
            </Text>
            <ChevronRight size={16} color="#9ca3af" />
          </View>
        </View>
      </View>
    </Pressable>
  );
});
