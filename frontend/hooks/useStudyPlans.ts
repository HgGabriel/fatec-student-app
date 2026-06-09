import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StudyPlan } from '@/types/studyPlan';
import {
  fetchStudyPlans,
  fetchStudyPlan,
  createStudyPlan,
  CreateStudyPlanDto,
  ApiError,
} from '@/lib/api';

/**
 * Return type for useStudyPlans hook
 */
export interface UseStudyPlansReturn {
  studyPlans: StudyPlan[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

/**
 * Lista os planos de recuperação do aluno autenticado (TanStack Query).
 * Espelha o padrão de `useActivities`.
 */
export const useStudyPlans = (): UseStudyPlansReturn => {
  const { data, error, isLoading, refetch } = useQuery<StudyPlan[], ApiError>({
    queryKey: ['studyPlans'],
    queryFn: fetchStudyPlans,
  });

  const handleRefetch = async () => {
    await refetch();
  };

  return {
    studyPlans: data || [],
    loading: isLoading,
    error,
    refetch: handleRefetch,
  };
};

/**
 * Detalha um plano por id. O backend marca como lido (`lidoEm`) ao buscar.
 */
export const useStudyPlan = (id: string | undefined) => {
  const { data, error, isLoading, refetch } = useQuery<StudyPlan, ApiError>({
    queryKey: ['studyPlan', id],
    queryFn: () => fetchStudyPlan(id as string),
    enabled: !!id,
  });

  return {
    studyPlan: data,
    loading: isLoading,
    error,
    refetch,
  };
};

/**
 * Cria um plano de estudo (gerado pelo chat de IA) e invalida a lista.
 * Espelha o padrão de `useCreateActivity`.
 */
export const useCreateStudyPlan = () => {
  const queryClient = useQueryClient();
  return useMutation<StudyPlan, ApiError, CreateStudyPlanDto>({
    mutationFn: createStudyPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studyPlans'] });
    },
  });
};
