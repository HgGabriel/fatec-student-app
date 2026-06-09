import { View, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '@/lib/colors';

/** Formata número no padrão pt-BR (vírgula decimal). */
export const fmt1 = (n: number) => n.toFixed(1).replace('.', ',');

interface MetricRowProps {
  icon: LucideIcon;
  label: string;
  value: string;
  valueSuffix?: string;
  valueColor: string;
  barColor: string;
  /** Preenchimento da barra, 0–100. */
  fillPercent: number;
  /** Posição do marcador de limite, 0–100. */
  thresholdPercent: number;
  thresholdLabel: string;
  caption: string;
  captionClass: string;
}

/** Métrica com valor, barra de progresso e marcador do limite mínimo. */
export function MetricRow({
  icon: Icon,
  label,
  value,
  valueSuffix,
  valueColor,
  barColor,
  fillPercent,
  thresholdPercent,
  thresholdLabel,
  caption,
  captionClass,
}: MetricRowProps) {
  const fill = Math.max(0, Math.min(100, fillPercent));

  return (
    <View>
      <View className="flex-row items-end justify-between">
        <View className="flex-row items-center gap-2">
          <Icon size={15} color={colors.light.mutedForeground} />
          <Text className="text-sm font-semibold text-muted-foreground">{label}</Text>
        </View>
        <Text className="text-2xl font-bold tracking-tight" style={{ color: valueColor }}>
          {value}
          {valueSuffix ? (
            <Text className="text-sm font-medium text-muted-foreground">{valueSuffix}</Text>
          ) : null}
        </Text>
      </View>

      {/* Trilha + preenchimento + marcador do limite */}
      <View className="mt-3 h-2 w-full rounded-full bg-muted">
        <View
          className="h-full rounded-full"
          style={{ width: `${fill}%`, backgroundColor: barColor }}
        />
        <View
          className="absolute -top-1 h-4 w-0.5 rounded-full bg-foreground/30"
          style={{ left: `${thresholdPercent}%` }}
        />
      </View>

      <View className="mt-2 flex-row items-center justify-between">
        <Text className={`text-xs font-medium ${captionClass}`}>{caption}</Text>
        <Text className="text-[11px] text-muted-foreground">{thresholdLabel}</Text>
      </View>
    </View>
  );
}
