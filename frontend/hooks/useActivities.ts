import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity } from '@/types/student';
import {
  fetchActivities,
  createActivity,
  updateActivity,
  deleteActivity,
  CreateActivityDto,
  ApiError,
} from '@/lib/api';

/**
 * Return type for useActivities hook
 */
export interface UseActivitiesReturn {
  activities: Activity[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for managing activities data state with TanStack Query caching
 * 
 * @returns Object containing activities array, loading state, error state, and refetch function
 */
export const useActivities = (): UseActivitiesReturn => {
  const { data, error, isLoading, refetch } = useQuery<Activity[], ApiError>({
    queryKey: ['activities'],
    queryFn: fetchActivities,
  });

  /**
   * Refetch activities data, wrapping TanStack Query refetch to match original signature
   */
  const handleRefetch = async () => {
    await refetch();
  };

  return {
    activities: data || [],
    loading: isLoading,
    error,
    refetch: handleRefetch,
  };
};

/**
 * Hook for creating a new activity
 */
export const useCreateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation<Activity, ApiError, CreateActivityDto>({
    mutationFn: createActivity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });
};

/**
 * Hook for updating an existing activity
 */
export const useUpdateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation<Activity, ApiError, { id: string; activity: Partial<CreateActivityDto> }>({
    mutationFn: ({ id, activity }) => updateActivity(id, activity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });
};

/**
 * Hook for deleting an activity
 */
export const useDeleteActivity = () => {
  const queryClient = useQueryClient();
  return useMutation<void, ApiError, string>({
    mutationFn: deleteActivity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });
};

