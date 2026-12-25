import React from 'react';
import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import {
  BookOpen,
  Users,
  Award,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  LucideIcon,
} from 'lucide-react-native';
import { useRouter, type Href } from 'expo-router';
import { BREAKPOINTS } from '@/constants/breakpoints';

import { Student } from '@/types/student';
import { colors } from '@/lib/colors';
import { ProgressRing } from '@/components/ui/ProgressRing';
import {
  summarizeStudent,
  gradeStatus,
  attendanceStatus,
  type StatusStyle,
} from '@/lib/academicStatus';

interface StatsRowProps {
  student: Student;
}

/** Card de estatística secundário, clicável, dirigido por config. */
function StatCard({
  icon: Icon,
  label,
  caption,
  status,
  value,
  ring,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  caption?: string;
  status?: StatusStyle;
  /** Valor textual (usado quando não há anel). */
  value?: string;
  /** Quando definido, renderiza um anel de progresso no lugar do valor textual. */
  ring?: { percent: number; color: string };
  onPress: () => void;
}) {
  const { width } = useWindowDimensions();
  const isMobile = width < BREAKPOINTS.md;

  // Custom visual badge colors for the icon (non-AI looking, tailored specifically to status levels)
  let iconBg = 'bg-slate-100 dark:bg-zinc-800';
  let iconColor = colors.light.mutedForeground;

  if (status) {
    if (status.level === 'ok') {
      iconBg = 'bg-emerald-50 dark:bg-emerald-950/30';
      iconColor = '#10b981';
    } else if (status.level === 'warning') {
      iconBg = 'bg-amber-50 dark:bg-amber-950/30';
      iconColor = '#d97706';
    } else if (status.level === 'danger') {
      iconBg = 'bg-red-50 dark:bg-red-950/30';
      iconColor = colors.light.destructive;
    }
  } else {
    // For neutral stats like total subjects
    iconBg = 'bg-indigo-50 dark:bg-indigo-950/30';
    iconColor = '#6366f1';
  }

  if (isMobile) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        className="w-full flex-row items-center justify-between rounded-2xl border border-border/30 bg-muted/15 px-4 py-3.5">
        {/* Left column: Badge Icon + Texts */}
        <View className="flex-1 flex-row items-center gap-3.5">
          <View className={`h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon size={20} color={iconColor} />
          </View>

          <View className="flex-1">
            <Text className="text-base font-semibold tracking-tight text-foreground">{label}</Text>
            {caption ? (
              <Text className="mt-0.5 text-xs text-muted-foreground" numberOfLines={1}>
                {caption}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Right column: Value display */}
        <View className="items-end justify-center pl-4">
          {ring ? (
            <ProgressRing percent={ring.percent} color={ring.color} size={46} strokeWidth={5} />
          ) : (
            <Text
              className="text-xl font-bold tracking-tight text-foreground"
              style={status ? { color: status.colorHex } : undefined}>
              {value}
            </Text>
          )}
        </View>
      </Pressable>
    );
  }

  // Desktop (classico card vertical)
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      className="min-h-[120px] grow basis-[47%] justify-between rounded-2xl bg-muted/30 p-3 md:basis-0 md:p-4">
      <View className="mb-3 flex-row items-center gap-2">
        <Icon size={16} color={colors.light.mutedForeground} />
        <Text className="text-sm font-medium text-muted-foreground" numberOfLines={1}>
          {label}
        </Text>
      </View>

      <View className="flex-1 justify-center">
        {ring ? (
          <ProgressRing percent={ring.percent} color={ring.color} />
        ) : (
          <Text
            className="text-2xl font-light tracking-tight text-foreground md:text-3xl"
            style={status ? { color: status.colorHex } : undefined}>
            {value}
          </Text>
        )}
      </View>

      {caption ? (
        <Text
          className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground/80"
          numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function StatsRow({ student }: StatsRowProps) {
  const router = useRouter();
  const go = (href: Href) => () => router.push(href);

  const summary = summarizeStudent(student);
  const gradeStyle = gradeStatus(student.averageGrade);
  const attendanceStyle = attendanceStatus(student.attendanceRate);

  const riskCount = summary.subjectsAtRisk.length;

  return (
    <View className="mx-auto mb-8 w-full max-w-7xl px-4 md:px-6">
      <Text className="mb-6 text-lg font-medium tracking-tight text-foreground">
        Sua Situação Acadêmica
      </Text>

      <View className="gap-6 rounded-3xl border border-border/40 bg-card p-4 shadow-sm md:p-8">
        {/* Hero acionável: risco ou tudo em dia */}
        <Pressable
          onPress={go('/disciplinas')}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="min-h-[44px] flex-row items-center gap-4">
          <View
            className={`h-14 w-14 items-center justify-center rounded-2xl ${
              summary.allClear ? 'bg-emerald-100' : 'bg-red-100'
            }`}>
            {summary.allClear ? (
              <CheckCircle2 size={26} color="#10b981" />
            ) : (
              <AlertTriangle size={26} color={colors.light.destructive} />
            )}
          </View>

          <View className="flex-1">
            {summary.allClear ? (
              <>
                <Text className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                  Tudo em dia
                </Text>
                <Text className="mt-0.5 text-sm text-muted-foreground">
                  Nenhuma disciplina em risco no momento.
                </Text>
              </>
            ) : (
              <>
                <Text className="text-xl font-semibold tracking-tight text-red-600 md:text-2xl">
                  {riskCount} {riskCount === 1 ? 'disciplina' : 'disciplinas'} em risco
                </Text>
                {summary.worstSubject ? (
                  <Text className="mt-0.5 text-sm text-muted-foreground" numberOfLines={1}>
                    Atenção:{' '}
                    <Text className="font-semibold text-foreground">
                      {summary.worstSubject.subject.name}
                    </Text>{' '}
                    · média {summary.worstSubjectAverage.toFixed(1)}
                  </Text>
                ) : null}
              </>
            )}
          </View>

          <ChevronRight size={20} color={colors.light.mutedForeground} />
        </Pressable>

        {/* Cards secundários clicáveis */}
        <View className="flex-col gap-2.5 md:flex-row md:flex-wrap md:gap-3">
          <StatCard
            icon={Award}
            label="Média Geral"
            value={student.averageGrade.toFixed(1)}
            caption={student.averageGrade >= 6 ? 'Acima da média' : 'Abaixo de 6.0'}
            status={gradeStyle}
            onPress={go('/notas')}
          />

          <StatCard
            icon={Users}
            label="Frequência"
            ring={{ percent: student.attendanceRate, color: attendanceStyle.colorHex }}
            caption={`${student.totalAbsences} faltas · limite 75%`}
            onPress={go('/presenca')}
          />

          <StatCard
            icon={BookOpen}
            label="Disciplinas"
            value={String(student.totalSubjects)}
            caption={
              summary.completedCount > 0 ? `${summary.completedCount} concluídas` : 'Em curso'
            }
            onPress={go('/disciplinas')}
          />
        </View>
      </View>
    </View>
  );
}
