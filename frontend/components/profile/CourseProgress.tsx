import { View, Text } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { GraduationCap } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

interface CourseProgressProps {
  progress: number; // 0 to 100
}

export function CourseProgress({ progress }: CourseProgressProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const trackColor = scheme === 'dark' ? '#262626' : '#f3f4f6';

  const size = 160;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <View className="items-center rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
      <Text className="mb-4 text-lg font-bold text-foreground">Progresso do Curso</Text>

      <View className="relative items-center justify-center" style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <LinearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#d71921" />
              <Stop offset="100%" stopColor="#991b1b" />
            </LinearGradient>
          </Defs>

          {/* Background Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />

          {/* Progress Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#progressGradient)"
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        {/* Center Content */}
        <View className="absolute inset-0 items-center justify-center">
          <GraduationCap size={24} color="#d71921" className="mb-1" />
          <Text className="text-xs font-medium text-muted-foreground">Conclusão</Text>
          <Text className="text-3xl font-bold text-foreground">{progress}%</Text>
        </View>
      </View>
    </View>
  );
}
