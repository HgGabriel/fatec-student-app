import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Platform,
  UIManager,
  LayoutAnimation,
  ActivityIndicator,
} from 'react-native';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useStudent } from '@/hooks/useStudent';
import {
  BookOpen,
  User,
  TrendingUp,
  Users,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react-native';

// Ativa animações de layout no Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Tipos
import { SubjectEnrollment } from '@/types/student';

interface GradeEntry {
  label: string;
  value: number | null;
}

interface SubjectCardProps {
  subject: SubjectEnrollment;
  isExpanded: boolean;
  onToggle: () => void;
}

// Subcomponente: Card de Disciplina
const SubjectCard: React.FC<SubjectCardProps> = React.memo(
  ({ subject, isExpanded, onToggle }) => {
    const { name, code } = subject.subject;
    const { professor, grades, attendance } = subject;

    // Cálculo de média
    const validGrades = Object.values(grades).filter(
      (g): g is number => g !== null
    );
    const average =
      validGrades.length > 0
        ? (validGrades.reduce((a, b) => a + b, 0) / validGrades.length).toFixed(
            1
          )
        : '-';

    // Cálculo de frequência
    const attendanceRate = attendance.totalClasses
      ? Math.round(
          ((attendance.totalClasses - attendance.absences) /
            attendance.totalClasses) *
            100
        )
      : 0;

    // Preparação das notas para exibição
    const gradeEntries: GradeEntry[] = Object.entries(grades).map(
      ([label, value]) => ({
        label,
        value,
      })
    );

    return (
      <Card className="overflow-hidden mb-4">
        {/* Cabeçalho Clicável */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onToggle}
          className="px-5 pt-5 pb-4"
        >
          <View className="flex-row items-center justify-between">
            {/* Ícone + Título */}
            <View className="flex-row items-center flex-1">
              <View className="w-14 h-14 bg-primary/10 rounded-xl justify-center items-center border border-primary/20">
                <BookOpen color="#d71921" size={28} />
              </View>
              <View className="ml-3 flex-1">
                <Text
                  className="text-base font-semibold text-foreground"
                  numberOfLines={1}
                >
                  {name}
                </Text>
                <Text className="text-sm text-muted-foreground">{code}</Text>
              </View>
            </View>

            {/* Métricas */}
            <View className="flex-row items-center gap-4 mr-2">
              <Metric icon={TrendingUp} label="Média" value={average} />
              <Metric icon={Users} label="Frequência" value={`${attendanceRate}%`} />
            </View>

            {/* Chevron */}
            {isExpanded ? (
              <ChevronUp color="#999999" size={24} />
            ) : (
              <ChevronDown color="#999999" size={24} />
            )}
          </View>
        </TouchableOpacity>

        {/* Conteúdo Expandido */}
        {isExpanded && (
          <View className="px-5 pb-5 pt-4 border-t border-border/40">
            <View className="space-y-5">
              {/* Professor */}
              <View className="flex-row items-center gap-3">
                <User color="#999999" size={20} />
                <Text className="text-sm text-foreground flex-1">
                  {professor}
                </Text>
              </View>

              <Separator className="bg-border/50" />

              {/* Notas com Scroll Horizontal */}
              <View>
                <Text className="text-xs font-medium text-muted-foreground mb-3">
                  Notas Lançadas
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="-mx-5"
                  contentContainerClassName="px-5 gap-3"
                >
                  {gradeEntries.map(({ label, value }) => (
                    <GradeItem key={label} label={label} value={value} />
                  ))}
                </ScrollView>
              </View>
            </View>
          </View>
        )}
      </Card>
    );
  }
);

// Subcomponente: Métrica Pequena
const Metric: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string;
}> = ({ icon: Icon, label, value }) => (
  <View className="items-center min-w-[44px]">
    <Icon color="#d71921" size={20} />
    <Text className="text-xs text-muted-foreground">{label}</Text>
    <Text className="text-sm font-bold text-foreground">{value}</Text>
  </View>
);

// Subcomponente: Item de Nota
const GradeItem: React.FC<{ label: string; value: number | null }> = ({
  label,
  value,
}) => {
  const hasValue = value !== null;
  return (
    <View
      className={cn(
        'w-20 py-3 rounded-lg border items-center',
        hasValue
          ? 'bg-primary/10 border-primary/30'
          : 'bg-muted/50 border-border/30'
      )}
    >
      <Text className="text-xs font-medium text-muted-foreground">{label}</Text>
      <Text
        className={cn(
          'text-base font-bold mt-1',
          hasValue ? 'text-primary' : 'text-muted-foreground'
        )}
      >
        {hasValue ? value.toFixed(1) : '-'}
      </Text>
    </View>
  );
};

// Componente Principal
export default function DisciplinasScreen() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { student, loading, error, refetch } = useStudent();

  const toggleExpand = useCallback((code: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === code ? null : code));
  }, []);

  // Estado de carregamento
  if (loading) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color="#d71921" />
        <Text className="text-muted-foreground mt-4">
          Carregando disciplinas...
        </Text>
      </View>
    );
  }

  // Estado de erro
  if (error) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <View className="w-16 h-16 bg-destructive/10 rounded-full justify-center items-center mb-4">
          <AlertCircle color="#ef4444" size={32} />
        </View>
        <Text className="text-lg font-semibold text-foreground mb-2">
          Erro ao carregar disciplinas
        </Text>
        <Text className="text-sm text-muted-foreground text-center mb-6">
          {error.message}
        </Text>
        <TouchableOpacity
          onPress={refetch}
          className="bg-primary px-6 py-3 rounded-lg"
          activeOpacity={0.8}
        >
          <Text className="text-primary-foreground font-semibold">
            Tentar Novamente
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Estado sem dados
  if (!student || !student.subjects || student.subjects.length === 0) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <BookOpen color="#999999" size={48} />
        <Text className="text-lg font-semibold text-foreground mt-4 mb-2">
          Nenhuma disciplina encontrada
        </Text>
        <Text className="text-sm text-muted-foreground text-center">
          Você não está matriculado em nenhuma disciplina neste semestre.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="pb-6"
    >
      <View className="p-6 space-y-6">
        {/* Cabeçalho */}
        <View className="space-y-1">
          <Text className="text-3xl font-bold text-foreground tracking-tight">
            Disciplinas
          </Text>
          <Text className="text-base text-muted-foreground">
            Matriculadas neste semestre
          </Text>
        </View>

        {/* Lista de Disciplinas */}
        <View className="space-y-0">
          {student.subjects.map((subject) => {
            const code = subject.subject.code;
            const isExpanded = expandedId === code;

            return (
              <SubjectCard
                key={code}
                subject={subject}
                isExpanded={isExpanded}
                onToggle={() => toggleExpand(code)}
              />
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// Utilitário de classes condicionais
const cn = (...inputs: (string | undefined | null | false)[]) =>
  inputs.filter(Boolean).join(' ');