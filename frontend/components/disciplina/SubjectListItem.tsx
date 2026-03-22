import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { SubjectData } from '@/types/student';

interface SubjectListItemProps {
  subject: SubjectData;
  onPress: () => void;
}

export const SubjectListItem = React.memo(function SubjectListItem({ subject, onPress }: SubjectListItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      className="mb-3 min-h-[56px] flex-row items-center rounded-2xl border border-border/40 bg-card p-4 shadow-sm">
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
        <BookOpen size={24} color="#d71921" />
      </View>

      <View className="flex-1">
        <Text className="text-base font-bold leading-tight text-foreground" numberOfLines={1}>
          {subject.subject.name}
        </Text>
        <Text className="mt-0.5 text-sm text-muted-foreground">{subject.subject.code}</Text>
      </View>

      <ChevronRight size={20} className="text-muted-foreground" color="#9ca3af" />
    </Pressable>
  );
});
