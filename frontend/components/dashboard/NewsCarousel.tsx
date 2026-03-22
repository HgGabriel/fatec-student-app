import { View, Text, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { useState, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');
// Clamp width on desktop so it doesn't stretch infinitely
const MAX_CONTAINER_WIDTH = 1280; // 7xl max-width
const containerWidth = Math.min(width, MAX_CONTAINER_WIDTH);
const CARD_WIDTH = containerWidth - 48; // Padding offset

const NEWS_ITEMS = [
  {
    id: 1,
    title: 'Semana de Tecnologia 2024',
    subtitle: 'Inovação e Futuro',
    description: 'Participe das palestras e workshops exclusivos.',
    date: '25-30 Out',
    image:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2070&auto=format&fit=crop', // Tech image
    color: 'bg-primary',
  },
  {
    id: 2,
    title: 'Renovação de Matrícula',
    subtitle: 'Prazo Final',
    description: 'Não perca o prazo para garantir sua vaga no próximo semestre.',
    date: 'Até 15 Nov',
    image:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=2070&auto=format&fit=crop', // Study/Library image
    color: 'bg-blue-600',
  },
  {
    id: 3,
    title: 'Oportunidade de Estágio',
    subtitle: 'Parceria IBM',
    description: 'Vagas abertas para alunos a partir do 3º semestre.',
    date: 'Novo',
    image:
      'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=2084&auto=format&fit=crop', // Office/Meeting image
    color: 'bg-emerald-600',
  },
];

export function NewsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (activeIndex + 1) % NEWS_ITEMS.length;
      scrollRef.current?.scrollTo({
        x: nextIndex * (CARD_WIDTH + 16),
        animated: true,
      });
      setActiveIndex(nextIndex);
    }, 4000);

    return () => clearInterval(interval);
  }, [activeIndex]);

  const onMomentumScrollEnd = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / (CARD_WIDTH + 16));
    setActiveIndex(currentIndex);
  };

  return (
    <View className="mb-6">
      <View className="mb-3 flex-row items-center justify-between px-6">
        <Text className="text-lg font-bold text-foreground">Destaques</Text>
        <TouchableOpacity>
          <Text className="text-sm font-medium text-primary">Ver todos</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 16 }}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 16}
        onMomentumScrollEnd={onMomentumScrollEnd}>
        {NEWS_ITEMS.map((item) => (
          <View
            key={item.id}
            style={{ width: CARD_WIDTH }}
            className="relative h-48 overflow-hidden rounded-3xl border-[2px] border-[#000000] bg-card shadow-sm">
            {/* Background Image with Overlay */}
            <Image
              source={{ uri: item.image }}
              style={{ position: 'absolute', width: '100%', height: '100%' }}
              contentFit="cover"
              transition={200}
            />
            <View className="absolute h-full w-full bg-black/40" />

            {/* Content */}
            <View className="flex-1 justify-between p-5">
              <View className="flex-row items-start justify-between">
                <View className={`${item.color} rounded-full px-3 py-1`}>
                  <Text className="text-xs font-bold text-white">{item.date}</Text>
                </View>
              </View>

              <View>
                <Text className="mb-1 text-sm font-medium uppercase tracking-wider text-white/80">
                  {item.subtitle}
                </Text>
                <Text className="mb-2 text-2xl font-bold leading-tight text-white shadow-sm">
                  {item.title}
                </Text>

                <TouchableOpacity className="flex-row items-center self-start rounded-xl bg-white/20 px-4 py-2 backdrop-blur-md">
                  <Text className="mr-2 font-semibold text-white">Leia mais</Text>
                  <ArrowRight size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Indicators */}
      <View className="mt-4 flex-row justify-center gap-2">
        {NEWS_ITEMS.map((_, index) => (
          <View
            key={index}
            className={`h-2 rounded-full ${
              index === activeIndex ? 'w-6 bg-primary' : 'w-2 bg-zinc-300 dark:bg-zinc-700'
            }`}
          />
        ))}
      </View>
    </View>
  );
}
