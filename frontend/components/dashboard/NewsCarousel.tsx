import React, { memo, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  useColorScheme,
  DimensionValue,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ArrowUpRight, Calendar, Clock } from 'lucide-react-native';
import { useSharedValue } from 'react-native-reanimated';
import Carousel, { Pagination } from 'react-native-reanimated-carousel';
import { router } from 'expo-router';
import { BREAKPOINTS } from '@/constants/breakpoints';
import { NEWS_ITEMS, newsImage } from '@/mocks/newsItems';
import { uiScale } from '@/lib/textScaling';
import type { NewsItem } from '@/mocks/newsItems';

const PRIMARY_COLOR = '#B20000';

interface FeaturedHighlightCardProps {
  item: NewsItem;
  height?: DimensionValue;
  isMobile?: boolean;
}

const FeaturedHighlightCard = memo(function FeaturedHighlightCard({
  item,
  height = 420,
  isMobile = false,
}: FeaturedHighlightCardProps) {
  const handlePress = () => {
    router.push({
      pathname: '/(app)/noticia/[id]',
      params: { id: item.id },
    });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Destaque Principal: ${item.subtitle} - ${item.title}`}
      accessibilityHint="Toque para ler a matéria completa"
      style={{ height, width: '100%' }}
      onPress={handlePress}
    >
      {({ pressed }) => (
        <View 
          style={{ height }}
          className={`w-full relative rounded-[28px] overflow-hidden bg-muted border border-border/40 shadow-sm ${
            pressed ? 'opacity-95 scale-[0.99]' : ''
          }`}
        >
          {/* Imagem de Fundo Completa */}
          <Image
            source={newsImage(item.image)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={300}
            // Sem recyclingKey o expo-image não recarrega quando o
            // reanimated-carousel reaproveita a view (loop/autoPlay),
            // deixando a imagem em branco no mobile.
            recyclingKey={`news-${item.id}`}
            accessible={false}
            accessibilityIgnoresInvertColors
          />

          {/* Gradiente de Contraste Escuro (mais suave no mobile para destacar o card de vidro) */}
          <LinearGradient
            colors={
              isMobile
                ? ['transparent', 'rgba(0, 0, 0, 0.15)', 'rgba(0, 0, 0, 0.45)']
                : ['transparent', 'rgba(0, 0, 0, 0.35)', 'rgba(0, 0, 0, 0.85)']
            }
            locations={[0, 0.4, 1]}
            className="absolute inset-0 w-full h-full"
          />

          {/* Badges Flutuantes Superiores */}
          <View className={`absolute left-4 right-4 flex-row items-center justify-between ${isMobile ? 'top-3 left-3 right-3' : 'top-4 left-4 right-4'}`}>
            {/* Categoria/Subtitle Badge */}
            <View className={`bg-primary rounded-full shadow-sm ${isMobile ? 'px-2 py-0.5' : 'px-3 py-1.5'}`}>
              <Text className="text-[9px] font-bold uppercase tracking-widest text-primary-foreground">
                {item.subtitle}
              </Text>
            </View>

            {/* Data Badge (Glassmorphic) */}
            <View className={`bg-black/40 border border-white/20 rounded-full flex-row items-center gap-1 shadow-sm ${isMobile ? 'px-2 py-0.5' : 'px-2.5 py-1.5'}`}>
              <Calendar size={10} color="#ffffff" />
              <Text className="text-[9px] font-semibold text-white tracking-tight">
                {item.date}
              </Text>
            </View>
          </View>

          {/* Conteúdo de Texto Inferior */}
          {isMobile ? (
            <View 
              className="absolute bottom-3 left-3 right-3 p-3 rounded-xl bg-card/85 dark:bg-card/75 border border-white/20 dark:border-white/10 shadow-lg"
              style={{
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
                elevation: 4,
              }}
            >
              <Text className="text-primary text-[9px] font-bold uppercase tracking-wider mb-0.5">
                Em Destaque
              </Text>
              <Text className="text-sm font-bold tracking-tight text-foreground leading-tight mb-1" numberOfLines={2}>
                {item.title}
              </Text>
              <Text className="text-[11px] text-muted-foreground leading-normal mb-2.5" numberOfLines={1}>
                {item.description}
              </Text>

              {/* CTA Link */}
              <View className="flex-row items-center justify-between border-t border-border/40 pt-2">
                <View className="flex-row items-center gap-1">
                  <Text className="text-[10px] font-bold text-primary uppercase tracking-wider">
                    Ler matéria completa
                  </Text>
                  <ArrowUpRight size={12} color={PRIMARY_COLOR} />
                </View>
                <View className="bg-primary p-1.5 rounded-full shadow-sm">
                  <ArrowRight size={12} color="#ffffff" />
                </View>
              </View>
            </View>
          ) : (
            <View className="absolute bottom-0 left-0 right-0 p-5 md:p-6">
              <Text className="text-white/80 text-[10px] font-bold uppercase tracking-wider mb-1">
                Em Destaque
              </Text>
              <Text className="text-xl md:text-2xl font-bold tracking-tight text-white leading-snug mb-2" numberOfLines={2}>
                {item.title}
              </Text>
              <Text className="text-xs md:text-sm text-white/70 leading-relaxed mb-4" numberOfLines={2}>
                {item.description}
              </Text>

              {/* CTA Link */}
              <View className="flex-row items-center justify-between border-t border-white/10 pt-3">
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-[11px] font-bold text-white uppercase tracking-wider">Ler matéria completa</Text>
                  <ArrowUpRight size={14} color="#ffffff" />
                </View>
                <View className="bg-white/10 p-2 rounded-full border border-white/10">
                  <ArrowRight size={14} color="#ffffff" />
                </View>
              </View>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
});

interface ListNewsCardProps {
  item: NewsItem;
}

const ListNewsCard = memo(function ListNewsCard({ item }: ListNewsCardProps) {
  const handlePress = () => {
    router.push({
      pathname: '/(app)/noticia/[id]',
      params: { id: item.id },
    });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Notícia: ${item.subtitle} - ${item.title}`}
      accessibilityHint="Toque para ler esta matéria"
      className="w-full"
      onPress={handlePress}
    >
      {({ pressed }) => (
        <View 
          className={`flex-row items-center p-3 rounded-2xl bg-card border border-border/40 hover:bg-accent/40 active:bg-accent/60 transition-all w-full ${
            pressed ? 'opacity-90 scale-[0.99]' : ''
          }`}
        >
          {/* Miniatura Quadrada */}
          <View className="w-20 h-20 md:w-24 md:h-24 rounded-xl overflow-hidden bg-muted border border-border/20 relative shadow-sm mr-4">
            <Image
              source={newsImage(item.image)}
              className="absolute inset-0 w-full h-full"
              contentFit="cover"
              transition={300}
              accessible={false}
              accessibilityIgnoresInvertColors
            />
            {/* Pequena tag de data flutuante na miniatura para Mobile/List */}
            <View className="absolute bottom-1 right-1 bg-black/60 px-1.5 py-0.5 rounded-md">
              <Text className="text-[9px] font-semibold text-white">{item.date}</Text>
            </View>
          </View>

          {/* Conteúdo de Texto à Direita */}
          <View className="flex-1 justify-center py-0.5">
            <View className="flex-row items-center mb-1">
              <Text className="text-[10px] font-bold uppercase tracking-widest text-primary">
                {item.subtitle}
              </Text>
            </View>

            <Text className="text-sm font-bold tracking-tight text-foreground leading-snug mb-1" numberOfLines={2}>
              {item.title}
            </Text>

            <Text className="text-xs text-muted-foreground leading-normal mb-2" numberOfLines={1}>
              {item.description}
            </Text>

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1">
                <Calendar size={11} className="text-muted-foreground" color="currentColor" />
                <Text className="text-[10px] text-muted-foreground font-medium">{item.date}</Text>
              </View>
              <View className="flex-row items-center">
                <Text className="text-xs font-bold text-primary mr-1">Ler matéria</Text>
                <ArrowRight size={12} className="text-primary" color="currentColor" />
              </View>
            </View>
          </View>
        </View>
      )}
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
    return isDesktop ? widthBase : widthBase - 24;
  }, [containerWidth, windowWidth, isDesktop]);

  // Para mobile, o card agora é imersivo e retangular (proporção 5:3 aproximadamente)
  const carouselMobileHeight = useMemo(() => {
    return Math.max(225, Math.floor(carouselWidth * 0.60));
  }, [carouselWidth]);

  if (!NEWS_ITEMS.length) return null;

  const dotInactiveColor = colorScheme === 'dark' ? '#3f3f46' : '#d4d4d8';

  return (
    <View className="mb-4" onLayout={onContainerLayout}>
      <View className="mb-6 flex-row items-center justify-between px-3 mx-auto w-full max-w-7xl">
        <Text className="text-lg font-semibold tracking-tight text-foreground">Destaques</Text>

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
        <View className="mx-auto w-full max-w-7xl px-3">
          <View className="flex-row gap-6 lg:gap-8">
            {/* Destaque Principal (Esquerda - 58%) */}
            <View className="w-[55%] lg:w-[58%]">
              <FeaturedHighlightCard item={NEWS_ITEMS[0]} height={Math.round(460 * uiScale())} isMobile={false} />
            </View>

            {/* Outras Notícias (Direita - 42%) */}
            <View className="w-[45%] lg:w-[42%] flex-col gap-3 justify-between" style={{ minHeight: Math.round(460 * uiScale()) }}>
              {NEWS_ITEMS.slice(1, 5).map((item) => (
                <ListNewsCard key={item.id} item={item} />
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View className="items-center" style={{ height: carouselMobileHeight + 36 }}>
          <Carousel
            ref={carouselRef}
            loop
            width={carouselWidth + 24}
            height={carouselMobileHeight}
            style={{ width: carouselWidth + 24, height: carouselMobileHeight }}
            autoPlay={true}
            autoPlayInterval={5000}
            data={NEWS_ITEMS}
            scrollAnimationDuration={1000}
            onProgressChange={(_, absoluteProgress) => {
              progress.value = absoluteProgress;
            }}
            renderItem={({ item }) => (
              <View style={{ width: carouselWidth, marginHorizontal: 12, height: carouselMobileHeight }}>
                <FeaturedHighlightCard item={item} height={carouselMobileHeight} isMobile={true} />
              </View>
            )}
          />

          <Pagination.Basic
            progress={progress}
            data={NEWS_ITEMS}
            size={8}
            dotStyle={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: dotInactiveColor,
            }}
            activeDotStyle={{
              width: 18,
              height: 8,
              borderRadius: 4,
              backgroundColor: PRIMARY_COLOR,
            }}
            containerStyle={{
              gap: 6,
              marginTop: 14,
            }}
            horizontal
            onPress={onPressPagination}
          />
        </View>
      )}
    </View>
  );
}
