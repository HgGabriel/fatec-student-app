import { View } from 'react-native';
import { Skeleton } from '@/components/ui/skeleton';

/** Placeholder com a mesma silhueta do GradeCard, exibido durante o carregamento. */
export function GradeCardSkeleton() {
  return (
    <View className="flex-row overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm">
      <View className="w-1.5 bg-muted" />

      <View className="flex-1 p-5">
        {/* Header */}
        <View className="flex-row items-start gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <View className="flex-1 gap-2">
            <Skeleton className="h-4 w-3/4 rounded-md" />
            <Skeleton className="h-3 w-1/2 rounded-md" />
          </View>
          <Skeleton className="h-12 w-14 rounded-xl" />
        </View>

        {/* Células de nota */}
        <View className="mt-4 flex-row gap-2">
          <Skeleton className="h-12 flex-1 rounded-xl" />
          <Skeleton className="h-12 flex-1 rounded-xl" />
          <Skeleton className="h-12 flex-1 rounded-xl" />
          <Skeleton className="h-12 flex-1 rounded-xl" />
        </View>

        {/* Footer */}
        <View className="mt-4 flex-row items-center justify-between border-t border-border/40 pt-3">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-16 rounded-md" />
        </View>
      </View>
    </View>
  );
}
