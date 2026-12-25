import React, { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ArrowRight } from 'lucide-react-native';
import { newsImage, type NewsItem } from '@/mocks/newsItems';

/**
 * Fatec Red — the single vibrant primary colour allowed by the design guidelines.
 * Used here only where a NativeWind token cannot be applied (e.g. icon colour).
 */
const PRIMARY_COLOR = '#B20000';

interface NewsCardProps {
  item: NewsItem;
  /** When true, renders the card in "grid" mode (desktop). */
  isDesktop: boolean;
  /**
   * Explicit pixel width for the mobile carousel card.
   * Required when `isDesktop` is false so the card occupies exactly one "slot"
   * and the scroll snap interval is correct.
   */
  cardWidth?: number;
}

/**
 * NewsCard — memoized card component.
 *
 * Memoized to avoid recreation on every auto-scroll tick (activeIndex changes
 * every 5 s, which would otherwise force every card in the list to re-render).
 * Follows `list-performance-item-memo` from the React Native skills guide.
 */
export const NewsCard = memo(function NewsCard({ item, isDesktop, cardWidth }: NewsCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.subtitle}: ${item.title}`}
      accessibilityHint="Toque para ler mais sobre este destaque"
      style={({ pressed }) => [
        // Only apply explicit width on mobile — desktop cards flex inside the grid.
        !isDesktop && cardWidth ? { width: cardWidth } : undefined,
        pressed && styles.pressed,
      ]}
      className={`relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-card shadow-sm ${
        isDesktop ? 'flex-1 min-w-[300px] h-64' : 'h-56'
      }`}
    >
      {/* Background image — marked as decorative (accessible=false) since the
          card text already conveys all the relevant information. */}
      <Image
        source={newsImage(item.image)}
        className="absolute inset-0 w-full h-full"
        contentFit="cover"
        transition={300}
        accessible={false}
        accessibilityIgnoresInvertColors
      />

      {/* Layered overlay: general dimming + extra bottom shadow for text legibility */}
      <View className="absolute h-full w-full bg-black/30" />
      <View className="absolute bottom-0 h-3/5 w-full bg-black/40" />

      {/* Card content */}
      <View className="flex-1 justify-between p-3">
        {/* Date badge — always uses primary colour per "Foco Monocromático de Ação" */}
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

          {/* CTA button
              Note: `backdrop-blur-md` applies only on Web (CSS backdrop-filter).
              On native iOS/Android it falls back gracefully to the semi-transparent
              bg-white/20 background — visually acceptable and documented here. */}
          <View className="flex-row items-center self-start rounded-2xl bg-white/20 px-5 py-2.5 backdrop-blur-md">
            <Text className="mr-2 font-semibold text-white">Leia mais</Text>
            <ArrowRight size={16} color={PRIMARY_COLOR} />
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  /** Press feedback: subtle scale + opacity — only GPU-composited transforms per
   *  the `animation-gpu-properties` guideline (no layout property animation). */
  pressed: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },
});
