import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '@/lib/colors';

interface ProgressRingProps {
  /** Percentual de 0 a 100 (valores fora do intervalo são clampados). */
  percent: number;
  /** Cor do arco de progresso (e do rótulo central). */
  color: string;
  size?: number;
  strokeWidth?: number;
  /** Cor da trilha de fundo. Default: cor de borda neutra. */
  trackColor?: string;
}

/**
 * Anel de progresso circular com o percentual ao centro.
 * Fonte única reutilizada pelo StatsRow (dashboard) e pelo AttendanceCard.
 */
export function ProgressRing({
  percent,
  color,
  size = 52,
  strokeWidth = 6,
  trackColor = colors.light.border,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const clamped = Math.max(0, Math.min(100, percent));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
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
        <Text className="font-bold" style={{ color, fontSize: size < 50 ? 11 : 14 }}>
          {clamped.toFixed(0)}%
        </Text>
      </View>
    </View>
  );
}
