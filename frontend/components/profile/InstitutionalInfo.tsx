import { View, Text } from 'react-native';
import { User, Mail, GraduationCap, Calendar } from 'lucide-react-native';
import { Student } from '@/types/student';

interface InstitutionalInfoProps {
  student: Student;
}

export function InstitutionalInfo({ student }: InstitutionalInfoProps) {
  return (
    <View className="mb-6 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
      <Text className="mb-4 text-lg font-bold text-foreground">Informações Institucionais</Text>

      <View className="gap-4">
        <InfoItem icon={User} label="RA" value={student.ra} />
        <InfoItem icon={Mail} label="Email Institucional" value={student.email} />
        <InfoItem
          icon={GraduationCap}
          label="Curso"
          value={student.courseName || 'Análise e Desenvolvimento de Sistemas'}
        />
        <InfoItem
          icon={Calendar}
          label="Data de Ingresso"
          value="01/2023" // Mocked as it might not be in the student object yet
        />
      </View>
    </View>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View className="flex-row items-start">
      <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-full bg-muted">
        <Icon size={16} className="text-muted-foreground" color="#737373" />
      </View>
      <View className="flex-1">
        <Text className="mb-0.5 text-xs font-medium text-muted-foreground">{label}</Text>
        <Text className="text-base font-semibold leading-tight text-foreground">{value}</Text>
      </View>
    </View>
  );
}
