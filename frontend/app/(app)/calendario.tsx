import React, { useState, useCallback } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Activity } from '@/types/student';
import { useActivities } from '@/hooks/useActivities';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTopBar } from '@/lib/topBarContext';
import {
  FilePenLine,
  ClipboardList,
  Mic,
  Calendar as CalendarIcon,
  Clock,
} from 'lucide-react-native';

// --- Funções Auxiliares ---

// Mapeia o tipo de atividade para um ícone e cor específicos
const getActivityVisuals = (type: string) => {
  switch (type) {
    case 'exam':
      return { Icon: FilePenLine, color: 'bg-red-500' };
    case 'assignment':
      return { Icon: ClipboardList, color: 'bg-blue-500' };
    case 'presentation':
      return { Icon: Mic, color: 'bg-purple-500' };
    default:
      return { Icon: CalendarIcon, color: 'bg-gray-500' };
  }
};

// Agrupa as atividades por período de tempo
const groupActivities = (activities: Activity[]) => {
  const groups: { [key: string]: Activity[] } = {
    Hoje: [],
    Amanhã: [],
    'Esta Semana': [],
    Próximos: [],
    Concluídos: [],
  };

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const endOfWeek = new Date(today);
  endOfWeek.setDate(today.getDate() + (7 - today.getDay()));

  activities
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .forEach((activity) => {
      const activityDate = new Date(
        new Date(activity.date).getFullYear(),
        new Date(activity.date).getMonth(),
        new Date(activity.date).getDate()
      );

      if (activityDate < today) {
        groups.Concluídos.push(activity);
      } else if (activityDate.getTime() === today.getTime()) {
        groups.Hoje.push(activity);
      } else if (activityDate.getTime() === tomorrow.getTime()) {
        groups.Amanhã.push(activity);
      } else if (activityDate <= endOfWeek) {
        groups['Esta Semana'].push(activity);
      } else {
        groups.Próximos.push(activity);
      }
    });

  return Object.entries(groups)
    .filter(([, activities]) => activities.length > 0)
    .map(([title, data]) => ({ title, data }));
};

// --- Componente de Item Memoizado ---
const ActivityItem = React.memo(({ activity, onPress }: { activity: Activity, onPress: () => void }) => {
  const { Icon, color } = getActivityVisuals(activity.type);
  const activityDate = new Date(activity.date);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-start pb-8 min-h-[44px]">
      {/* Ponto na linha do tempo */}
      <View className="z-10 mt-1">
        <Avatar alt={''}>
          <AvatarFallback className={color}>
            <Icon color="#ffffff" size={20} />
          </AvatarFallback>
        </Avatar>
      </View>
      {/* Card da Atividade */}
      <View className="ml-4 flex-1">
        <Card className="border border-border/40 shadow-sm">
          <CardHeader>
            <CardTitle className="leading-tight">{activity.title}</CardTitle>
            <CardDescription>{activity.subject}</CardDescription>
          </CardHeader>
          <CardContent>
            <View className="flex-row items-center gap-2">
              <Clock color="#999999" size={16} />
              <Text className="text-sm text-muted-foreground">
                {activityDate.toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                })}
              </Text>
            </View>
          </CardContent>
        </Card>
      </View>
    </Pressable>
  );
});

// --- Componente da Tela ---

export default function CalendarioScreen() {
  useTopBar({ title: 'Calendário', subtitle: 'Suas atividades por data', isNested: true });
  const { isConnected } = useNetworkStatus();
  const { activities, loading, error } = useActivities();
  const groupedActivities = groupActivities(activities);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  const handlePressActivity = useCallback((activity: Activity) => {
    setSelectedActivity(activity);
  }, []);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text className="text-lg text-muted-foreground">Carregando atividades...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="mb-4 text-lg text-destructive">Erro ao carregar atividades</Text>
        <Text className="text-sm text-muted-foreground">{error.message}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1">
        <View className="w-full max-w-7xl mx-auto p-6">
          {/* Cabeçalho da Página */}
          <View className="mb-6">
            <Text className="text-3xl font-bold text-foreground">Calendário Acadêmico</Text>
            <Text className="text-lg text-muted-foreground">
            Suas próximas atividades e prazos.
            </Text>
          </View>

          {isConnected === false && (
            <View className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 flex-row items-center justify-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <Text className="text-sm font-medium text-amber-700">
                Você está offline. Exibindo calendário em cache.
              </Text>
            </View>
          )}

          {/* Acordeão com os grupos de atividades */}
          <Accordion
            type="multiple"
            defaultValue={['Hoje', 'Amanhã', 'Esta Semana']}
            className="w-full">
            {groupedActivities.map(({ title, data }) => (
              <AccordionItem key={title} value={title}>
                <AccordionTrigger>
                  <Text className="text-lg font-semibold text-foreground">{title}</Text>
                </AccordionTrigger>
                <AccordionContent>
                  <View className="pl-4">
                    {/* Linha do tempo vertical */}
                    <View className="absolute left-9 top-0 h-full w-px bg-border" />
                    {data.map((activity) => (
                      <ActivityItem 
                        key={activity.id} 
                        activity={activity} 
                        onPress={() => handlePressActivity(activity)} 
                      />
                    ))}
                  </View>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </View>
      </ScrollView>

      {/* Dialog para Detalhes da Atividade */}
      <Dialog open={!!selectedActivity} onOpenChange={() => setSelectedActivity(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedActivity?.title}</DialogTitle>
            <DialogDescription>{selectedActivity?.subject}</DialogDescription>
          </DialogHeader>
          <View className="my-4">
            <Text className="text-base text-muted-foreground">
              <Text className="font-bold text-foreground">Data:</Text>{' '}
              {selectedActivity &&
                new Date(selectedActivity.date).toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
            </Text>
            <Badge
              variant={selectedActivity?.type === 'exam' ? 'destructive' : 'default'}
              className="mt-2 self-start rounded-md">
              <Text className="font-bold text-white">
                {selectedActivity?.type === 'exam' ? 'Prova' : 'Trabalho'}
              </Text>
            </Badge>
          </View>
          <DialogFooter>
            <DialogClose asChild>
              <Button className="min-h-[44px]">
                <Text>Fechar</Text>
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SafeAreaView>
  );
}
