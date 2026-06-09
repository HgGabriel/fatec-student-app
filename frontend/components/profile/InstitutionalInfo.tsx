import { View, Text } from 'react-native';
import { User, Mail, GraduationCap, Calendar, TrendingUp } from 'lucide-react-native';
import { Student } from '@/types/student';
import { useColorScheme } from 'nativewind';
import { colors } from '@/lib/colors';

interface InstitutionalInfoProps {
  student: Student;
  courseProgress: number;
}

export function InstitutionalInfo({ student, courseProgress }: InstitutionalInfoProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const iconColor = colors[scheme].mutedForeground;

  return (
    <View className="rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
      <Text className="mb-5 text-lg font-bold text-foreground">Informações Institucionais</Text>

      <View className="gap-3">
        <InfoItem icon={User} label="RA" value={student.ra} iconColor={iconColor} />
        <View className="h-px w-full bg-border/40" />

        <InfoItem icon={Mail} label="Email Institucional" value={student.email} iconColor={iconColor} />
        <View className="h-px w-full bg-border/40" />

        <InfoItem
          icon={GraduationCap}
          label="Curso"
          value={student.courseName || 'Análise e Desenvolvimento de Sistemas'}
          iconColor={iconColor}
        />
        <View className="h-px w-full bg-border/40" />

        <InfoItem
          icon={Calendar}
          label="Data de Ingresso"
          value="01/2023"
          iconColor={iconColor}
        />
        <View className="h-px w-full bg-border/40" />

        {/* Progresso do Curso */}
        <View className="flex-row items-start py-1">
          <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-xl bg-muted/60">
            <TrendingUp size={16} color={iconColor} />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Progresso do Curso
              </Text>
              <Text className="text-[10px] font-bold text-primary">{courseProgress}%</Text>
            </View>
            <View className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted/60">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${courseProgress}%` }}
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
  iconColor,
}: {
  icon: any;
  label: string;
  value: string;
  iconColor: string;
}) {
  return (
    <View className="flex-row items-start py-1">
      <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-xl bg-muted/60">
        <Icon size={16} color={iconColor} />
      </View>
      <View className="flex-1">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</Text>
        <Text className="mt-0.5 text-base font-semibold leading-tight text-foreground">{value}</Text>
      </View>
    </View>
  );
}
