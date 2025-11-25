import { useState, useEffect, useCallback } from 'react';
import { Activity } from '@/types/student';
import { fetchActivities, ApiError } from '@/lib/api';

/**
 * Return type for useActivities hook
 */
export interface UseActivitiesReturn {
  activities: Activity[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for managing activities data state
 * Fetches student activities from the API and provides loading/error states
 * 
 * @returns Object containing activities array, loading state, error state, and refetch function
 * 
 * @example
 * const { activities, loading, error, refetch } = useActivities();
 * 
 * if (loading) return <LoadingSpinner />;
 * if (error) return <ErrorDisplay error={error} onRetry={refetch} />;
 * return <ActivityList activities={activities} />;
 */
export const useActivities = (): UseActivitiesReturn => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Fetch activities data from API
   */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await fetchActivities();
      setActivities(data);
    } catch (err) {
      const apiError = err as ApiError;
      setError(new Error(apiError.message || 'Failed to fetch activities'));
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Refetch activities data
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
    activities,
    loading,
    error,
    refetch,
  };
};
