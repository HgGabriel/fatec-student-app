import { View, Text } from 'react-native';
import React from 'react';
import { HeaderRight } from '@/components/HeaderRight';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showUserControls?: boolean;
}

export function PageHeader({ title, subtitle, showUserControls = true }: PageHeaderProps) {
  return (
    <View className="mb-6 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <View className="flex-row">
        {/* Accent Strip - FATEC Red */}
        <View className="w-1.5 bg-primary" />

        {/* Content */}
        <View className="flex-1 flex-row items-center justify-between p-4 py-5">
          <View className="flex-1">
            <Text className="text-2xl font-bold tracking-tight text-foreground">
              {title}
            </Text>
            {subtitle && (
              <Text className="mt-1 text-sm text-muted-foreground">{subtitle}</Text>
            )}
          </View>

          {showUserControls && (
            <View className="ml-4">
              <HeaderRight />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
