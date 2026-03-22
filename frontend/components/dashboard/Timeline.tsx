import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  Clock,
  FileText,
  GraduationCap,
  Presentation,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { Activity } from '@/types/student';

interface TimelineProps {
  activities: Activity[];
}

export const Timeline = React.memo(function Timeline({ activities }: TimelineProps) {
  const [expanded, setExpanded] = useState(false);

  if (!activities || activities.length === 0) {
    return (
      <View className="mx-6 items-center rounded-2xl border border-border/40 bg-muted/30 px-6 py-8">
        <Text className="text-muted-foreground">Nenhuma atividade próxima.</Text>
      </View>
    );
  }

  const displayedActivities = expanded ? activities : activities.slice(0, 4);
  const showButton = activities.length > 3;

  return (
    <View className="px-6 pb-10">
      <View className="mb-4 flex-row items-center gap-2">
        <Text className="text-lg font-bold text-foreground">Próximas Atividades</Text>
        <View className="rounded-full bg-primary/10 px-2 py-0.5">
          <Text className="text-xs font-bold text-primary">{activities.length}</Text>
        </View>
      </View>

      <View className="relative pl-4">
        {/* Vertical Line */}
        <View className="absolute bottom-4 left-[19px] top-4 w-[2px] translate-x-4 bg-border" />

        {displayedActivities.map((activity, index) => {
          const isLast = index === displayedActivities.length - 1;
          const date = new Date(activity.date);
          const day = date.getDate();
          const month = date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');

          const isFaded = !expanded && index === 3;

          let icon;
          let bgColor;
          let textColor;
          let iconColor;
          let typeLabel;

          switch (activity.type) {
            case 'exam':
              icon = <GraduationCap size={16} color="#d71921" />;
              bgColor = 'bg-red-100';
              textColor = 'text-primary';
              iconColor = '#d71921';
              typeLabel = 'Presencial';
              break;
            case 'presentation':
              icon = <Presentation size={16} color="#d97706" />;
              bgColor = 'bg-amber-100';
              textColor = 'text-amber-600';
              iconColor = '#d97706';
              typeLabel = 'Apresentação';
              break;
            default: // assignment
              icon = <FileText size={16} color="#2563eb" />;
              bgColor = 'bg-blue-100';
              textColor = 'text-blue-600';
              iconColor = '#2563eb';
              typeLabel = 'Entrega até 23:59';
          }

          return (
            <View key={activity.id} className={`mb-6 flex-row ${isLast ? 'mb-0' : ''}`}>
              {/* Timeline Dot */}
              <View className="z-10 mr-4 items-center">
                <View
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-4 border-background ${bgColor}`}>
                  {icon}
                </View>
              </View>

              {/* Content Card */}
              <View
                className="flex-1 rounded-2xl border border-border/40 bg-card p-4 shadow-sm"
                style={{ opacity: isFaded ? 0.45 : 1 }}>
                <View className="mb-2 flex-row items-start justify-between">
                  <View className="mr-2 flex-1">
                    <Text className="text-base font-bold leading-tight text-foreground">
                      {activity.title}
                    </Text>
                    <Text className="mt-1 text-sm text-muted-foreground">{activity.subject}</Text>
                  </View>
                  <View className={`rounded-lg px-2 py-1 ${bgColor.replace('100', '50')}`}>
                    <Text className={`text-xs font-bold ${textColor}`}>
                      {day} {month}
                    </Text>
                  </View>
                </View>

                <View className="mt-1 flex-row items-center">
                  <Clock size={12} className="mr-1 text-muted-foreground" color="#9ca3af" />
                  <Text className="text-xs text-muted-foreground">{typeLabel}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {showButton && (
        <Pressable
          onPress={() => setExpanded(!expanded)}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="mt-6 min-h-[44px] flex-row items-center justify-center p-2">
          <Text className="mr-1 text-sm font-bold text-primary">
            {expanded ? 'Mostrar menos' : 'Mostrar mais'}
          </Text>
          {expanded ? (
            <ChevronUp size={16} className="text-primary" color="#d71921" />
          ) : (
            <ChevronDown size={16} className="text-primary" color="#d71921" />
          )}
        </Pressable>
      )}
    </View>
  );
});
