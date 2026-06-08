import { View, Text, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { SubjectData } from '@/types/student';

interface InactiveSubjectsProps {
  /** Disciplinas sem aulas registradas (totalClasses === 0). */
  subjects: SubjectData[];
}

/**
 * Lista compacta e de baixo contraste para disciplinas que ainda não têm aulas
 * lançadas. Elas não competem visualmente com as disciplinas em andamento — não
 * exigem ação do aluno —, mas seguem acessíveis via toque para o detalhe.
 */
export function InactiveSubjects({ subjects }: InactiveSubjectsProps) {
  const router = useRouter();
  if (subjects.length === 0) return null;

  return (
    <View className="mt-2">
      <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Sem aulas registradas ({subjects.length})
      </Text>
      <View className="overflow-hidden rounded-2xl border border-border/40 bg-card/50">
        {subjects.map((item, i) => (
          <Pressable
            key={item.subject.code}
            onPress={() =>
              router.push({ pathname: '/disciplina/[id]', params: { id: item.subject.code } })
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            className={`flex-row items-center gap-2 px-4 py-3 ${i > 0 ? 'border-t border-border/30' : ''}`}>
            <Text className="flex-1 text-sm text-muted-foreground" numberOfLines={1}>
              {item.subject.name}
            </Text>
            <ChevronRight size={16} color="#9ca3af" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
