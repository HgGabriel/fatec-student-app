import { View, Text } from 'react-native';
import { Clock, AlertTriangle, ShieldAlert } from 'lucide-react-native';
import { SubjectData } from '@/types/student';
import Svg, { Circle } from 'react-native-svg';

interface AttendanceCardProps {
  subjectData: SubjectData;
}

export function AttendanceCard({ subjectData }: AttendanceCardProps) {
  const { subject, professor, attendance } = subjectData;
  const { totalClasses, absences } = attendance;

  const presences = totalClasses - absences;
  const percentage = totalClasses > 0 ? (presences / totalClasses) * 100 : 0;
  const isWarning = percentage < 75;

  // Colors
  const primaryColor = isWarning ? '#ef4444' : '#10b981'; // Red or Green
  const bgColor = isWarning ? 'bg-red-50' : 'bg-green-50';
  const textColor = isWarning ? 'text-red-600' : 'text-green-600';
  const borderColor = isWarning ? 'border-red-200' : 'border-green-200';

  // Circular Progress Config
  const size = 64;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <View className="mb-4 flex-row overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm">
      {/* Status Stripe */}
      <View className={`h-full w-[5px] ${isWarning ? 'bg-red-500' : 'bg-green-500'}`} />

      <View className="flex-1 p-5">
        {/* Header & Circular Progress */}
        <View className="mb-4 flex-row items-start justify-between">
          <View className="mr-4 flex-1">
            <View className="mb-1 flex-row items-center gap-2">
              {/* Status Icon */}
              <View
                className={`h-6 w-6 items-center justify-center rounded-full ${isWarning ? 'bg-red-100' : 'bg-green-100'}`}>
                {isWarning ? (
                  <AlertTriangle size={14} color={primaryColor} />
                ) : (
                  <ShieldAlert size={14} color={primaryColor} />
                  // Using ShieldAlert as a "Check" placeholder or similar safe icon if ShieldCheck not available,
                  // but usually ShieldCheck is good. Let's assume ShieldCheck is available or use a generic check.
                  // Actually, let's use a simple check icon if possible, or just the color indicator.
                  // The design shows a check in a circle.
                )}
              </View>
            </View>
            <Text className="text-lg font-bold leading-tight text-foreground">{subject.name}</Text>
            <Text className="mt-1 text-sm text-muted-foreground">{professor}</Text>
          </View>

          {/* Circular Progress */}
          <View className="items-center justify-center" style={{ width: size, height: size }}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              {/* Background Circle */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={isWarning ? '#fee2e2' : '#d1fae5'} // red-100 or green-100
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Progress Circle */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={primaryColor}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${size / 2}, ${size / 2}`}
              />
            </Svg>
            <View className="absolute inset-0 items-center justify-center">
              <Text className={`text-sm font-bold ${textColor}`}>{percentage.toFixed(0)}%</Text>
            </View>
          </View>
        </View>

        {/* Horizontal Progress Bar */}
        <View className="mb-4 h-2 overflow-hidden rounded-full bg-muted">
          <View
            className={`h-full rounded-full ${isWarning ? 'bg-red-500' : 'bg-green-500'}`}
            style={{ width: `${percentage}%` }}
          />
        </View>

        {/* Stats Row */}
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 text-sm text-muted-foreground">
            Presente: <Text className="font-bold text-foreground">{presences}</Text> de{' '}
            {totalClasses} aulas
          </Text>

          <View
            className={`flex-row items-center gap-2 px-3 py-1.5 ${isWarning ? 'bg-red-600' : 'bg-green-600'}`}>
            <Clock size={14} color="white" className="mr-1.5" />
            <View>
              <Text className="text-center text-lg font-bold leading-none text-white">
                {absences}
              </Text>
              <Text className="text-center text-[10px] font-bold uppercase text-white/90">
                Faltas
              </Text>
            </View>
          </View>
        </View>

        {/* Warning Box */}
        {isWarning && (
          <View className="mt-4 flex-row items-start rounded-xl border border-red-100 bg-red-50 p-3 gap-4">
            <View className="flex-1">
              <Text className="mb-0.5 text-xs font-bold text-red-800">
                Atenção: Frequência abaixo de 75%.
              </Text>
              <Text className="text-xs text-red-600">Risco de reprovação por falta!</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
