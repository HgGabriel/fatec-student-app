import React from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

import { useTopBarState } from '@/lib/topBarContext';
import { colors } from '@/lib/colors';
import { Text } from '@/components/ui/text';
import { HeaderRight } from '@/components/HeaderRight';
import { LinearGradient } from 'expo-linear-gradient';

const ROW_TOP_HEIGHT = 56;

export function TopBar() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { config } = useTopBarState();
  const { colorScheme } = useColorScheme();
  const iconColor = colors[colorScheme ?? 'light'].foreground;

  const hasSubtitle = Boolean(config.subtitle);
  const showBack = Boolean(config.isNested);

  return (
    <View
      className="bg-card border-b border-border/40"
      style={{
        paddingTop: insets.top,
        marginBottom: isDesktop ? 24 : 0,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: colorScheme === 'dark' ? 0.25 : 0.04,
        shadowRadius: 3.84,
        elevation: 3,
        zIndex: 50,
      }}
    >
      {/* Row 1 — always visible */}
      <View
        className="flex-row items-center px-4"
        style={{ height: ROW_TOP_HEIGHT }}
      >
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            className="mr-2 h-10 w-10 items-center justify-center rounded-full bg-muted/40 active:opacity-90"
          >
            {({ pressed }) => (
              <View style={{ transform: [{ scale: pressed ? 0.92 : 1 }] }}>
                <ChevronLeft size={24} color={iconColor} />
              </View>
            )}
          </Pressable>
        ) : (
          <View className="w-1" />
        )}

        <View className="flex-1 justify-center">
          <Text
            className="text-lg font-bold tracking-tight text-foreground"
            numberOfLines={1}
          >
            {config.title}
          </Text>
          {hasSubtitle && (
            <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
              {config.subtitle}
            </Text>
          )}
        </View>

        {config.actions ? (
          <View className="mr-1 flex-row items-center">{config.actions}</View>
        ) : null}

        <HeaderRight />
      </View>

      {/* Accent strip — Fatec red identity with a premium fading gradient */}
      <LinearGradient
        colors={[
          'transparent',
          colors[colorScheme ?? 'light'].primary,
          colors[colorScheme ?? 'light'].primary,
          'transparent'
        ]}
        locations={[0, 0.35, 0.65, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: 1.5, width: '100%' }}
      />
    </View>
  );
}
