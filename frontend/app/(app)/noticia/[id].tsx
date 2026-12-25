import React from 'react';
import {
  View,
  ScrollView,
  Share,
  Linking,
  Platform,
  useWindowDimensions,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Calendar,
  Clock,
  User,
  Share2,
  ExternalLink,
  BookOpen,
} from 'lucide-react-native';

import { useTopBar } from '@/lib/topBarContext';
import { NEWS_ITEMS, newsImage } from '@/mocks/newsItems';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export default function NewsDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;

  const newsItem = NEWS_ITEMS.find((item) => item.id === Number(id));

  useTopBar({
    title: newsItem?.subtitle ?? 'Notícia',
    isNested: true,
  });

  if (!newsItem) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <BookOpen size={48} className="text-muted-foreground mb-4" />
        <Text className="text-lg font-bold text-foreground mb-2">Notícia não encontrada</Text>
        <Text className="text-sm text-muted-foreground text-center mb-6">
          A matéria selecionada pode ter sido removida ou arquivada.
        </Text>
        <Button onPress={() => router.back()} className="h-10 px-6">
          <Text className="text-white font-bold">Voltar ao Início</Text>
        </Button>
      </View>
    );
  }

  const handleShare = async () => {
    try {
      const shareUrl = newsItem.sourceUrl || 'https://www.fatecmaua.com.br/';
      await Share.share({
        title: newsItem.title,
        message: `${newsItem.title}\n\nLeia a matéria completa em:\n${shareUrl}`,
        url: Platform.OS === 'ios' ? shareUrl : undefined,
      });
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
    }
  };

  const handleOpenSource = () => {
    const targetUrl = newsItem.sourceUrl || 'https://www.fatecmaua.com.br/';
    Linking.openURL(targetUrl).catch((err) =>
      console.error('Erro ao abrir URL:', err)
    );
  };

  // Separa o texto por parágrafos para estilizar no formato de jornal
  const paragraphs = newsItem.body.split('\n\n');

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        <View className="mx-auto w-full max-w-4xl">
          {/* Hero Image Section */}
          <View className="relative w-full overflow-hidden" style={{ height: isDesktop ? 400 : 260 }}>
            <Image
              source={newsImage(newsItem.image)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={300}
              accessible={true}
              accessibilityLabel={`Imagem da matéria: ${newsItem.title}`}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.75)']}
              className="absolute inset-0 w-full h-full justify-end"
            />
            {/* Categoria/Subtitle por cima do gradiente */}
            <View className="absolute bottom-4 left-4 right-4 flex-row items-center justify-between">
              <View className="bg-primary rounded-full px-3 py-1 shadow-sm">
                <Text className="text-[10px] font-bold uppercase tracking-widest text-primary-foreground">
                  {newsItem.subtitle}
                </Text>
              </View>

              {/* Share floating button on mobile */}
              {!isDesktop && (
                <Pressable
                  onPress={handleShare}
                  className="bg-black/50 p-2 rounded-full border border-white/20 active:opacity-75"
                >
                  <Share2 size={16} color="#ffffff" />
                </Pressable>
              )}
            </View>
          </View>

          {/* Editorial Content Container */}
          <View className="px-5 py-6">
            {/* Tags e metadados superiores */}
            <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2 mb-4 border-b border-border/40 pb-4">
              {newsItem.author && (
                <View className="flex-row items-center gap-1.5">
                  <User size={14} className="text-muted-foreground" />
                  <Text className="text-xs font-semibold text-muted-foreground">
                    Por {newsItem.author}
                  </Text>
                </View>
              )}

              <View className="flex-row items-center gap-1.5">
                <Calendar size={14} className="text-muted-foreground" />
                <Text className="text-xs text-muted-foreground">{newsItem.date}</Text>
              </View>

              {newsItem.readTime && (
                <View className="flex-row items-center gap-1.5">
                  <Clock size={14} className="text-muted-foreground" />
                  <Text className="text-xs text-muted-foreground">{newsItem.readTime} de leitura</Text>
                </View>
              )}
            </View>

            {/* Manchete Principal (Título) */}
            <Text className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground leading-tight mb-3">
              {newsItem.title}
            </Text>

            {/* Gravata (Descrição ou Subtítulo do Jornal) */}
            <Text className="text-base font-medium text-muted-foreground leading-relaxed mb-6 border-l-2 border-primary/50 pl-3 italic">
              {newsItem.description}
            </Text>

            {/* Linha Fina / Divisor */}
            <View className="h-[1px] bg-border/40 mb-6" />

            {/* Corpo da Matéria (Tipografia estilo Editorial) */}
            <View className="gap-4 mb-8">
              {paragraphs.map((p, index) => (
                <Text
                  key={index}
                  className="text-base md:text-lg text-foreground/90 leading-relaxed text-justify"
                  style={{
                    fontFamily: Platform.OS === 'ios' ? 'Georgia' : undefined,
                  }}
                >
                  {p}
                </Text>
              ))}
            </View>

            {/* Galeria de Fotos Adicionais (se existirem) */}
            {newsItem.gallery && newsItem.gallery.length > 0 && (
              <View className="mb-8">
                <Text className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Galeria de Fotos
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12 }}
                >
                  {newsItem.gallery.map((imgUrl, i) => (
                    <View
                      key={i}
                      className="w-64 h-40 rounded-xl overflow-hidden bg-muted border border-border/30 shadow-sm"
                    >
                      <Image
                        source={newsImage(imgUrl)}
                        className="w-full h-full"
                        contentFit="cover"
                        transition={200}
                      />
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Tags Badges */}
            {newsItem.tags && newsItem.tags.length > 0 && (
              <View className="flex-row flex-wrap gap-2 mb-8 border-t border-border/40 pt-4">
                {newsItem.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="px-3 py-1 rounded-full">
                    <Text className="text-xs font-semibold text-secondary-foreground">
                      #{tag}
                    </Text>
                  </Badge>
                ))}
              </View>
            )}

            {/* Ações Inferiores (Desktop / Geral) */}
            <View className="flex-col sm:flex-row gap-4 border-t border-border/40 pt-6">
              <Button
                variant="default"
                onPress={handleOpenSource}
                className="flex-1 flex-row items-center justify-center gap-2 h-12 rounded-xl"
              >
                <ExternalLink size={16} color="#ffffff" />
                <Text className="text-white font-bold text-sm">Acessar Portal Fatec</Text>
              </Button>

              {isDesktop && (
                <Button
                  variant="outline"
                  onPress={handleShare}
                  className="flex-row items-center justify-center gap-2 h-12 px-6 rounded-xl"
                >
                  <Share2 size={16} className="text-foreground" />
                  <Text className="text-foreground font-bold text-sm">Compartilhar Matéria</Text>
                </Button>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
