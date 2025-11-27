import { View, Text } from 'react-native';
import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <View className="mb-6 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <View className="flex-row">
        {/* Accent Strip - FATEC Red */}
        <View className="w-1.5 bg-[#d71921]" />

        {/* Content */}
        <View className="flex-1 p-4 py-5">
          <Text className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {title}
          </Text>
          {subtitle && (
            <Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</Text>
          )}
        </View>
      </View>
    </View>
  );
}
