import React from 'react';
import { View, Text } from 'react-native';
import { Clock, Calendar } from 'lucide-react-native';

export const ScheduleCard = React.memo(function ScheduleCard() {
  // Mocked schedule data
  const schedule = [
    { day: 'Segunda-feira', time: '19:00 - 22:30', room: 'Lab 5' },
    { day: 'Quarta-feira', time: '19:00 - 20:40', room: 'Sala 12' },
  ];

  return (
    <View className="mb-6 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
      <View className="mb-4 flex-row items-center gap-2">
        <Calendar size={20} color="#B20000" />
        <Text className="text-lg font-bold text-foreground">Horário das Aulas</Text>
      </View>

      <View className="gap-3">
        {schedule.map((item, index) => (
          <View
            key={index}
            className="flex-row items-center justify-between rounded-xl bg-muted/30 p-3">
            <View className="flex-row items-center gap-3">
              <View className="h-8 w-8 items-center justify-center rounded-lg border border-border/50 bg-background">
                <Text className="text-xs font-bold text-primary">
                  {item.day.substring(0, 3).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text className="font-semibold text-foreground">{item.day}</Text>
                <Text className="text-xs text-muted-foreground">{item.room}</Text>
              </View>
            </View>

            <View className="flex-row items-center gap-1.5 rounded-md border border-border/50 bg-background px-2 py-1">
              <Clock size={12} className="text-muted-foreground" color="#6b7280" />
              <Text className="text-xs font-medium text-foreground">{item.time}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
});
