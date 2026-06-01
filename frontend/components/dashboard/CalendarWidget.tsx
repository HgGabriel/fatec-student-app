import { memo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar as CalendarIcon, ChevronRight, Clock } from 'lucide-react-native';
import { Card, CardContent } from '@/components/ui/card';
import { router } from 'expo-router';

export const CalendarWidget = memo(function CalendarWidget() {
  // Mock data for now
  const events = [
    {
      id: 1,
      title: 'Início das Provas P1',
      date: '02/10',
      time: '19:00',
      type: 'exam',
    },
    {
      id: 2,
      title: 'Feriado - Proclamação da República',
      date: '15/11',
      time: 'Dia todo',
      type: 'holiday',
    },
  ];

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <View className="mb-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <CalendarIcon size={20} color="#B20000" />
            <Text className="text-lg font-bold text-foreground">Próximos Eventos</Text>
          </View>
          <Pressable
            onPress={() => router.push('/calendario')}
            className="flex-row items-center justify-center rounded-md p-2 min-h-[44px] active:opacity-70">
            <Text className="mr-1 text-sm font-medium text-primary">Ver todos</Text>
            <ChevronRight size={16} color="#B20000" />
          </Pressable>
        </View>

        <View className="space-y-3">
          {events.map((event) => (
            <View key={event.id} className="flex-row items-center rounded-lg bg-muted/50 p-3">
              <View className="mr-3 h-10 w-10 items-center justify-center rounded-lg border border-border bg-background">
                <Text className="text-xs font-bold text-muted-foreground">
                  {event.date.split('/')[0]}
                </Text>
                <Text className="text-xs font-bold text-primary">{event.date.split('/')[1]}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-foreground">{event.title}</Text>
                <View className="mt-1 flex-row items-center">
                  <Clock size={12} color="#71717a" />
                  <Text className="ml-1 text-xs text-muted-foreground">{event.time}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </CardContent>
    </Card>
  );
});
