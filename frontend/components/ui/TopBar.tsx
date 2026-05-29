import React from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

import { useTopBarState } from '@/lib/topBarContext';
import { colors } from '@/lib/colors';
import { Text } from '@/components/ui/text';
import { HeaderRight } from '@/components/HeaderRight';

const ROW_TOP_HEIGHT = 56;
const ROW_TITLE_MAX = 56;
const COLLAPSE_DISTANCE = 80;

export function TopBar() {
  const insets = useSafeAreaInsets();
  const { config, scrollY } = useTopBarState();
  const { colorScheme } = useColorScheme();
  const iconColor = colors[colorScheme ?? 'light'].foreground;

  const collapsible = config.collapsible !== false;
  const hasSubtitle = Boolean(config.subtitle);
  // isNested is set by each screen via useTopBar({ isNested: true }).
  // Do NOT call router.canGoBack() or usePathname() here — both read NavigationStateContext
  // synchronously during render, which crashes on theme-change re-renders in React 19 +
  // Expo Router 6 (the context briefly loses its link while the navigator tree is rebuilt).
  // isNested is sufficient: nested screens are always push-navigated and can always go back.
  const showBack = Boolean(config.isNested);

  const largeRowStyle = useAnimatedStyle(() => {
    if (!collapsible) {
      return { height: ROW_TITLE_MAX, opacity: 1 };
    }
    const height = interpolate(
      scrollY.value,
      [0, COLLAPSE_DISTANCE],
      [ROW_TITLE_MAX, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollY.value,
      [0, COLLAPSE_DISTANCE * 0.6],
      [1, 0],
      Extrapolation.CLAMP
    );
    return { height, opacity };
  });

  const compactTitleStyle = useAnimatedStyle(() => {
    if (!collapsible) {
      return { opacity: 0 };
    }
    const opacity = interpolate(
      scrollY.value,
      [COLLAPSE_DISTANCE * 0.5, COLLAPSE_DISTANCE],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  return (
    <View
      className="bg-card border-b border-border/60"
      style={{ paddingTop: insets.top }}
    >
      {/* Row 1 — always visible */}
      <View
        className="flex-row items-center px-3"
        style={{ height: ROW_TOP_HEIGHT }}
      >
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            className="mr-1 min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70"
          >
            <ChevronLeft size={26} color={iconColor} />
          </Pressable>
        ) : (
          <View className="w-2" />
        )}

        <Animated.View style={[{ flex: 1 }, compactTitleStyle]}>
          <Text
            className="text-base font-semibold text-foreground"
            numberOfLines={1}
          >
            {config.title}
          </Text>
        </Animated.View>

        {config.actions ? (
          <View className="mr-1 flex-row items-center">{config.actions}</View>
        ) : null}

        <HeaderRight />
      </View>

      {/* Row 2 — large title + subtitle (collapses on scroll) */}
      <Animated.View style={largeRowStyle} className="overflow-hidden">
        <View className="px-4 pb-2">
          <Text
            className="text-2xl font-bold tracking-tight text-foreground"
            numberOfLines={1}
          >
            {config.title}
          </Text>
          {hasSubtitle && (
            <Text className="mt-0.5 text-sm text-muted-foreground" numberOfLines={1}>
              {config.subtitle}
            </Text>
          )}
        </View>
      </Animated.View>

      {/* Accent strip — preserves the FATEC red identity from PageHeader */}
      <View className="h-[1.5px] w-full bg-primary" />
    </View>
  );
}
