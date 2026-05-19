import React, { memo, useState, useCallback, useMemo, useRef } from 'react';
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
import { useSharedValue } from 'react-native-reanimated';
import Carousel, { Pagination } from 'react-native-reanimated-carousel';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { NEWS_ITEMS } from '@/mocks/newsItems';
import type { NewsItem } from '@/mocks/newsItems';

const PRIMARY_COLOR = '#d71921';

interface NewsCardProps {
  item: NewsItem;
  isDesktop: boolean;
}

const NewsCard = memo(function NewsCard({ item, isDesktop }: NewsCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.subtitle}: ${item.title}`}
      accessibilityHint="Toque para ler mais sobre este destaque"
      style={({ pressed }) => [
        { width: '100%', paddingBottom: 16 },
        pressed && cardStyles.pressed,
      ]}
      className="flex-col"
    >
      {/* Imagem em Destaque */}
      <View className="w-full aspect-video md:aspect-auto md:h-60 rounded-[28px] overflow-hidden bg-muted border border-border/40 relative shadow-sm mb-3">
        <Image
          source={{ uri: item.image }}
          style={StyleSheet.absoluteFillObject}
          contentFit="cover"
          transition={300}
          accessible={false}
          accessibilityIgnoresInvertColors
        />
        {/* Badge Flutuante Minimalista */}
        <View className="absolute top-4 left-4 bg-background/95 px-4 py-1.5 rounded-full border border-border/40 shadow-sm backdrop-blur-md">
          <Text className="text-xs font-semibold text-foreground tracking-tight">{item.date}</Text>
        </View>
      </View>

      {/* Tipografia e Informações */}
      <View className="px-2">
        <View className="flex-row items-center mb-2">
          <View className="w-1.5 h-1.5 rounded-full bg-primary mr-2" />
          <Text className="text-xs font-bold uppercase tracking-widest text-primary">
            {item.subtitle}
          </Text>
        </View>
        <Text className="text-xl md:text-2xl font-bold tracking-tight text-foreground leading-snug mb-3" numberOfLines={2}>
          {item.title}
        </Text>
        <View className="flex-row items-center">
          <Text className="text-sm font-bold text-muted-foreground mr-1.5">Ler matéria</Text>
          <ArrowRight size={14} className="text-muted-foreground" color="currentColor" />
        </View>
      </View>
    </Pressable>
  );
});

const cardStyles = StyleSheet.create({
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});



export function NewsCarousel() {
  const { width: windowWidth } = useWindowDimensions();
  const colorScheme = useColorScheme();

  const [layoutWidth, setLayoutWidth] = useState<number | null>(null);
  const carouselRef = useRef<any>(null);
  const progress = useSharedValue(0);

  const onPressPagination = (index: number) => {
    carouselRef.current?.scrollTo({
      count: index - progress.value,
      animated: true,
    });
  };

  const containerWidth = layoutWidth ?? windowWidth;
  const isDesktop = containerWidth >= BREAKPOINTS.md;

  const onContainerLayout = useCallback(
    (e: { nativeEvent: { layout: { width: number } } }) => {
      const measuredW = e.nativeEvent.layout.width;
      if (measuredW > 0 && Math.abs((layoutWidth ?? 0) - measuredW) > 1) {
        setLayoutWidth(measuredW);
      }
    },
    [layoutWidth]
  );

  const carouselWidth = useMemo(() => {
    const widthBase = containerWidth || windowWidth;
    return isDesktop ? widthBase : widthBase - 48;
  }, [containerWidth, windowWidth, isDesktop]);

  // Calcula a altura ideal do carrossel para mobile baseado na proporção da tela
  // Usa 16:9 (0.5625) para a imagem + um offset fixo generoso (~115px) para comportar os textos
  const carouselMobileHeight = useMemo(() => {
    const imageHeight = carouselWidth * 0.5625;
    return Math.max(290, Math.floor(imageHeight + 115));
  }, [carouselWidth]);

  if (!NEWS_ITEMS.length) return null;

  const dotInactiveColor = colorScheme === 'dark' ? '#3f3f46' : '#d4d4d8';

  return (
    <View className="mb-4" onLayout={onContainerLayout}>
      <View className="mb-6 flex-row items-center justify-between px-6 mx-auto w-full max-w-7xl">
        <Text className="text-lg font-medium tracking-tight text-foreground">Destaques</Text>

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
        <View className="mx-auto w-full max-w-7xl px-6">
          <View className="flex-row flex-wrap gap-8">
            {NEWS_ITEMS.map((item) => (
              <View key={item.id} className="w-[calc(50%-16px)] lg:w-[calc(33.333%-22px)]" style={{ flex: 1, minHeight: 380 }}>
                <NewsCard item={item} isDesktop />
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View className="items-center">
          <Carousel
            ref={carouselRef}
            loop
            width={carouselWidth + 24}
            height={carouselMobileHeight}
            autoPlay={true}
            autoPlayInterval={5000}
            data={NEWS_ITEMS}
            scrollAnimationDuration={1000}
            onProgressChange={(_, absoluteProgress) => {
              progress.value = absoluteProgress;
            }}
            renderItem={({ item }) => (
              <View style={{ width: carouselWidth, marginHorizontal: 12, flex: 1 }}>
                <NewsCard item={item} isDesktop={false} />
              </View>
            )}
          />

          <Pagination.Basic
            progress={progress}
            data={NEWS_ITEMS}
            size={10}
            dotStyle={{
              borderRadius: 100,
              backgroundColor: dotInactiveColor,
            }}
            activeDotStyle={{
              borderRadius: 100,
              backgroundColor: PRIMARY_COLOR,
            }}
            containerStyle={{
              gap: 6,
              marginTop: 12,
            }}
            horizontal
            onPress={onPressPagination}
          />
        </View>
      )}
    </View>
  );
}
