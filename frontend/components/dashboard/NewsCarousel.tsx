import React, { memo, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  useColorScheme,
} from 'react-native';
import { Image } from 'expo-image';
import { ArrowRight } from 'lucide-react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Carousel from 'react-native-reanimated-carousel';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { NEWS_ITEMS } from '@/mocks/newsItems';
import type { NewsItem } from '@/mocks/newsItems';

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * FATEC Red — the single vibrant primary colour allowed by the design guidelines.
 * Used where a NativeWind token cannot be applied (icon colour, animated dot).
 */
const PRIMARY_COLOR = '#d71921';

// ─── NewsCard (memoized sub-component) ───────────────────────────────────────

interface NewsCardProps {
  item: NewsItem;
  /** When true, renders the card in "grid" mode (desktop). */
  isDesktop: boolean;
}

/**
 * Memoized to avoid recreation on every render.
 * Follows `list-performance-item-memo` from the React Native skills guide.
 */
const NewsCard = memo(function NewsCard({ item, isDesktop }: NewsCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.subtitle}: ${item.title}`}
      accessibilityHint="Toque para ler mais sobre este destaque"
      style={({ pressed }) => [
        { flex: 1 },
        pressed && cardStyles.pressed,
      ]}
      className={`relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-card shadow-sm ${
        isDesktop ? 'min-w-[300px] h-64' : 'h-56'
      }`}
    >
      {/* Background image — marked as decorative since the card text conveys
          all the relevant information. */}
      <Image
        source={{ uri: item.image }}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        transition={300}
        accessible={false}
        accessibilityIgnoresInvertColors
      />

      {/* Layered overlay: general dimming + extra bottom shadow for text legibility */}
      <View className="absolute h-full w-full bg-black/30" />
      <View className="absolute bottom-0 h-3/5 w-full bg-black/40" />

      {/* Card content */}
      <View className="flex-1 justify-between p-6">
        {/* Date badge — always primary colour per "Foco Monocromático de Ação" */}
        <View className="flex-row items-start">
          <View className="bg-primary rounded-full px-3 py-1 shadow-sm">
            <Text className="text-xs font-bold text-white">{item.date}</Text>
          </View>
        </View>

        {/* Title block */}
        <View>
          <Text className="mb-1.5 text-xs font-bold uppercase tracking-[0.15em] text-white/90">
            {item.subtitle}
          </Text>
          <Text className="mb-4 text-2xl font-extrabold leading-tight text-white">
            {item.title}
          </Text>

          {/* CTA — backdrop-blur-md applies only on Web (CSS backdrop-filter).
              On native it falls back gracefully to bg-white/20 (documented). */}
          <View className="flex-row items-center self-start rounded-2xl bg-white/20 px-5 py-2.5 backdrop-blur-md">
            <Text className="mr-2 font-semibold text-white">Leia mais</Text>
            <ArrowRight size={16} color={PRIMARY_COLOR} />
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const cardStyles = StyleSheet.create({
  /** Press feedback — only GPU-composited properties per `animation-gpu-properties`. */
  pressed: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },
});

// ─── PaginationDot (memoized sub-component) ──────────────────────────────────

interface PaginationDotProps {
  isActive: boolean;
  activeColor: string;
  inactiveColor: string;
}

const PaginationDot = memo(function PaginationDot({ isActive, activeColor, inactiveColor }: PaginationDotProps) {
  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: withTiming(isActive ? 24 : 8, { duration: 300 }),
      backgroundColor: withTiming(isActive ? activeColor : inactiveColor, { duration: 300 }),
    };
  }, [isActive, activeColor, inactiveColor]);

  return <Animated.View style={[{ height: 8, borderRadius: 4 }, animatedStyle]} />;
});

// ─── NewsCarousel ─────────────────────────────────────────────────────────────

export function NewsCarousel() {
  const { width: windowWidth } = useWindowDimensions();
  const colorScheme = useColorScheme();

  const [layoutWidth, setLayoutWidth] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Fall back to windowWidth on first render to avoid an empty carousel flash
  const containerWidth = layoutWidth ?? windowWidth;
  const isDesktop = containerWidth >= BREAKPOINTS.md;

  // ─── Layout measurement ───────────────────────────────────────────────────

  const onContainerLayout = useCallback(
    (e: { nativeEvent: { layout: { width: number } } }) => {
      const measuredW = e.nativeEvent.layout.width;
      // Only update state when the change is substantial (>1px) to avoid
      // micro-reflows triggering unnecessary re-renders.
      if (measuredW > 0 && Math.abs((layoutWidth ?? 0) - measuredW) > 1) {
        setLayoutWidth(measuredW);
      }
    },
    [layoutWidth]
  );

  // Layout parameters for Reanimated Carousel
  // We use windowWidth for default calculations if containerWidth isn't available
  // Calculate specific widths so gap effects look identical across platforms.
  const carouselWidth = useMemo(() => {
    const widthBase = containerWidth || windowWidth;
    return isDesktop ? widthBase : widthBase - 48; // Expose the adjacent cards slightly or match the old gap approach
  }, [containerWidth, windowWidth, isDesktop]);

  // ─── Early return ─────────────────────────────────────────────────────────

  if (!NEWS_ITEMS.length) return null;

  const dotInactiveColor = colorScheme === 'dark' ? '#3f3f46' : '#d4d4d8';

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <View className="mb-8" onLayout={onContainerLayout}>
      {/* Section header */}
      <View className="mb-4 flex-row items-center justify-between px-6">
        <Text className="text-xl font-bold tracking-tight text-foreground">Destaques</Text>

        <Pressable
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Ver todos os destaques"
        >
          {({ pressed }) => (
            <Text className={`text-sm font-semibold text-primary ${pressed ? 'opacity-70' : ''}`}>
              Ver todos
            </Text>
          )}
        </Pressable>
      </View>

      {isDesktop ? (
        /**
         * Desktop grid view.
         * `max-w-7xl mx-auto` prevents the "Síndrome do Abismo na Direita"
         * (content stretching on ultra-wide screens) — required by the
         * "Despoluição Implacável" design guideline.
         */
        <View className="mx-auto w-full max-w-7xl px-6">
          <View className="flex-row flex-wrap gap-5">
            {NEWS_ITEMS.map((item) => (
              <NewsCard key={item.id} item={item} isDesktop />
            ))}
          </View>
        </View>
      ) : (
        /**
         * Mobile horizontal carousel utilizing react-native-reanimated-carousel.
         */
        <View className="items-center">
          <Carousel
            loop
            width={carouselWidth + 24} // We add 24 to the interval loop, the width of the gap.
            height={224} // h-56
            autoPlay={true}
            autoPlayInterval={5000}
            data={NEWS_ITEMS}
            scrollAnimationDuration={1000}
            onSnapToItem={(index) => setActiveIndex(index)}
            // Adjust the width block internally. We render the cards at `carouselWidth` so there is exactly `24px` left empty to function as a visual gap.
            renderItem={({ item }) => (
              <View style={{ width: carouselWidth, marginHorizontal: 12 }}>
                <NewsCard item={item} isDesktop={false} />
              </View>
            )}
          />

          {/* Pagination dots */}
          <View className="mt-5 flex-row justify-center gap-2">
            {NEWS_ITEMS.map((item, index) => (
              <PaginationDot
                key={`dot-${item.id}`}
                isActive={index === activeIndex}
                activeColor={PRIMARY_COLOR}
                inactiveColor={dotInactiveColor}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
