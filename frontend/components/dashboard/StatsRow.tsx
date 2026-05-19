import React from 'react';
import { View, Text } from 'react-native';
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
  return (
    <View className="mb-8 w-full max-w-7xl mx-auto px-6">
      <Text className="mb-6 text-lg font-medium tracking-tight text-foreground">Visão Geral</Text>
      
      <View className="rounded-3xl bg-card border border-border/40 p-6 md:p-8 flex-col md:flex-row gap-8 md:gap-0 shadow-sm overflow-hidden">
        
        {/* Main Highlight */}
        <View className="md:w-[30%] md:pr-8 md:border-r border-border/40 flex-col justify-between">
          <View className="flex-row items-center gap-2 mb-4 md:mb-8">
            <TrendingUp size={18} className="text-primary" color="currentColor" />
            <Text className="text-xs font-semibold uppercase tracking-wider text-primary">
              Desempenho
            </Text>
          </View>
          <View>
            <Text className="text-6xl font-light tracking-tighter text-foreground mb-1">
              {student.averageGrade.toFixed(1)}
            </Text>
            <Text className="text-sm font-medium text-muted-foreground">Média Geral</Text>
          </View>
        </View>

        {/* Secondary Stats Group */}
        <View className="md:flex-1 md:pl-10 flex-row flex-wrap justify-between gap-y-8">
          
          {/* Stat 1 */}
          <View className="w-[48%] md:w-auto md:flex-1">
            <View className="flex-row items-center gap-2 mb-2 md:mb-3">
              <Award size={16} className="text-muted-foreground" color="currentColor" />
              <Text className="text-sm font-medium text-muted-foreground">Progresso</Text>
            </View>
            <Text className="text-3xl md:text-4xl font-light tracking-tight text-foreground mb-1">
              {student.courseProgress}%
            </Text>
            <Text className="text-xs font-medium text-muted-foreground/80 uppercase tracking-widest">
              Concluído
            </Text>
          </View>

          {/* Stat 2 */}
          <View className="w-[48%] md:w-auto md:flex-1">
            <View className="flex-row items-center gap-2 mb-2 md:mb-3">
              <Users size={16} className="text-muted-foreground" color="currentColor" />
              <Text className="text-sm font-medium text-muted-foreground">Frequência</Text>
            </View>
            <Text className="text-3xl md:text-4xl font-light tracking-tight text-foreground mb-1">
              {student.attendanceRate.toFixed(0)}%
            </Text>
            <Text className="text-xs font-medium text-muted-foreground/80 uppercase tracking-widest">
              {student.totalAbsences} faltas
            </Text>
          </View>

          {/* Stat 3 */}
          <View className="w-full md:w-auto md:flex-1 pt-6 border-t border-border/40 md:pt-0 md:border-t-0">
            <View className="flex-row items-center gap-2 mb-2 md:mb-3">
              <BookOpen size={16} className="text-muted-foreground" color="currentColor" />
              <Text className="text-sm font-medium text-muted-foreground">Disciplinas</Text>
            </View>
            <Text className="text-3xl md:text-4xl font-light tracking-tight text-foreground mb-1">
              {student.totalSubjects}
            </Text>
            <Text className="text-xs font-medium text-muted-foreground/80 uppercase tracking-widest">
              Em curso
            </Text>
          </View>

        </View>
      </View>
    </View>
  );
}
