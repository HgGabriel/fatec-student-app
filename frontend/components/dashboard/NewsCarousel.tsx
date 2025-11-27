import { View, Text, ScrollView, Image, TouchableOpacity, Dimensions } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 48; // Full width minus padding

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
  return (
    <View className="mb-6">
      <View className="mb-3 flex-row items-center justify-between px-6">
        <Text className="text-lg font-bold text-foreground">Destaques</Text>
        <TouchableOpacity>
          <Text className="text-sm font-medium text-primary">Ver todos</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 16}>
        {NEWS_ITEMS.map((item) => (
          <View
            key={item.id}
            style={{ width: CARD_WIDTH }}
            className="-3xl relative h-48 overflow-hidden border border-border/50 bg-card shadow-sm">
            {/* Background Image with Overlay */}
            <Image
              source={{ uri: item.image }}
              className="absolute h-full w-full"
              resizeMode="cover"
            />
            <View className="absolute h-full w-full bg-black/40" />

            {/* Content */}
            <View className="flex-1 justify-between p-5">
              <View className="flex-row items-start justify-between">
                <View className={`${item.color} -full px-3 py-1`}>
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

                <TouchableOpacity className="-xl flex-row items-center self-start bg-white/20 px-4 py-2 backdrop-blur-md">
                  <Text className="mr-2 font-semibold text-white">Leia mais</Text>
                  <ArrowRight size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
