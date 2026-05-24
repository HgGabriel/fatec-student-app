import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useActivities } from '../useActivities';
import * as api from '@/lib/api';
import { Activity } from '@/types/student';

// Mock the API module
jest.mock('@/lib/api');
const mockedApi = api as jest.Mocked<typeof api>;

// Helper to create a QueryClientWrapper for React Query testing (no JSX to support .ts file)
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity, // Keep cache for transition/clear checks
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useActivities Hook', () => {
  const mockActivities: Activity[] = [
    {
      id: '1',
      title: 'Prova P3 - Programação Web',
      subject: 'Programação Web',
      date: '2025-10-13',
      type: 'exam',
      description: 'Prova sobre React e Node.js',
    },
    {
      id: '2',
      title: 'Trabalho Final',
      subject: 'Banco de Dados',
      date: '2025-10-20',
      type: 'assignment',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with loading state', () => {
    mockedApi.fetchActivities.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    expect(result.current.loading).toBe(true);
    expect(result.current.activities).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should fetch activities successfully', async () => {
    mockedApi.fetchActivities.mockResolvedValue(mockActivities);

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activities).toEqual(mockActivities);
    expect(result.current.activities).toHaveLength(2);
    expect(result.current.error).toBeNull();
    expect(mockedApi.fetchActivities).toHaveBeenCalledTimes(1);
  });

  it('should handle fetch error', async () => {
    const mockError = new Error('Failed to fetch activities');

    mockedApi.fetchActivities.mockRejectedValue(mockError);

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activities).toEqual([]);
    expect(result.current.error).toBeDefined();
    expect(result.current.error?.message).toBe('Failed to fetch activities');
  });

  it('should refetch data when refetch is called', async () => {
    mockedApi.fetchActivities.mockResolvedValue(mockActivities);

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedApi.fetchActivities).toHaveBeenCalledTimes(1);

    // Call refetch
    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedApi.fetchActivities).toHaveBeenCalledTimes(2);
    expect(result.current.activities).toEqual(mockActivities);
  });

  it('should handle empty activities array', async () => {
    mockedApi.fetchActivities.mockResolvedValue([]);

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activities).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should clear error on successful refetch', async () => {
    const mockError = new Error('Network error');

    // First call fails
    mockedApi.fetchActivities.mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useActivities(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeDefined();

    // Second call succeeds
    mockedApi.fetchActivities.mockResolvedValue(mockActivities);

    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.error).toBeNull();
    });

    expect(result.current.activities).toEqual(mockActivities);
  });
});
