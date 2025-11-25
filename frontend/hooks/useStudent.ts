import { useState, useEffect, useCallback } from 'react';
import { Student } from '@/types/student';
import { fetchStudentData, ApiError } from '@/lib/api';

/**
 * Return type for useStudent hook
 */
export interface UseStudentReturn {
  student: Student | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for managing student data state
 * Fetches student data from the API and provides loading/error states
 * 
 * @returns Object containing student data, loading state, error state, and refetch function
 * 
 * @example
 * const { student, loading, error, refetch } = useStudent();
 * 
 * if (loading) return <LoadingSpinner />;
 * if (error) return <ErrorDisplay error={error} onRetry={refetch} />;
 * if (student) return <StudentProfile student={student} />;
 */
export const useStudent = (): UseStudentReturn => {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Fetch student data from API
   */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await fetchStudentData();
      setStudent(data);
    } catch (err) {
      const apiError = err as ApiError;
      setError(new Error(apiError.message || 'Failed to fetch student data'));
      setStudent(null);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Refetch student data
   * Can be called manually to reload data
   */
  const refetch = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  // Fetch data on mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    student,
    loading,
    error,
    refetch,
  };
};
