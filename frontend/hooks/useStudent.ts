import { useQuery } from '@tanstack/react-query';
import { Student } from '@/types/student';
import { fetchStudentData, ApiError } from '@/lib/api';

/**
 * Return type for useStudent hook
 */
export interface UseStudentReturn {
  student: Student | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for managing student data state with TanStack Query caching
 * 
 * @returns Object containing student data, loading state, error state, and refetch function
 */
export const useStudent = (): UseStudentReturn => {
  const { data, error, isLoading, refetch } = useQuery<Student, ApiError>({
    queryKey: ['student'],
    queryFn: fetchStudentData,
  });

  /**
   * Refetch student data, wrapping TanStack Query refetch to match original signature
   */
  const handleRefetch = async () => {
    await refetch();
  };

  return {
    student: data || null,
    loading: isLoading,
    error,
    refetch: handleRefetch,
  };
};

