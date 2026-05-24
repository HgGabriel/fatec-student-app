import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useStudent } from '../useStudent';
import * as api from '@/lib/api';
import { Student } from '@/types/student';

// Mock the API module
jest.mock('@/lib/api');
const mockedApi = api as jest.Mocked<typeof api>;

// Helper to create a QueryClientWrapper for React Query testing (no JSX to support .ts file)
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity, // Keep cache so we can test cache clear/refetch states
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useStudent Hook', () => {
  const mockStudent: Student = {
    name: 'João Silva Santos',
    ra: '0050482311001',
    email: 'joao.santos@fatec.sp.gov.br',
    profilePhoto: 'https://example.com/photo.jpg',
    courseProgress: 68,
    courseName: 'Análise e Desenvolvimento de Sistemas',
    averageGrade: 8.2,
    attendanceRate: 95.5,
    totalAbsences: 11,
    totalSubjects: 5,
    subjects: [
      {
        subject: {
          name: 'Banco de Dados',
          code: 'BDD301',
        },
        grades: {
          P1: 8.5,
          P2: 7.0,
          T: 9.0,
          P3: null,
        },
        attendance: {
          totalClasses: 40,
          absences: 3,
        },
        professor: 'Prof. Dr. Carlos Mendes',
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with loading state', () => {
    mockedApi.fetchStudentData.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const { result } = renderHook(() => useStudent(), { wrapper: createWrapper() });

    expect(result.current.loading).toBe(true);
    expect(result.current.student).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('should fetch student data successfully', async () => {
    mockedApi.fetchStudentData.mockResolvedValue(mockStudent);

    const { result } = renderHook(() => useStudent(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.student).toEqual(mockStudent);
    expect(result.current.error).toBeNull();
    expect(mockedApi.fetchStudentData).toHaveBeenCalledTimes(1);
  });

  it('should handle fetch error', async () => {
    const mockError = new Error('Network error');

    mockedApi.fetchStudentData.mockRejectedValue(mockError);

    const { result } = renderHook(() => useStudent(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.student).toBeNull();
    expect(result.current.error).toBeDefined();
    expect(result.current.error?.message).toBe('Network error');
  });

  it('should refetch data when refetch is called', async () => {
    mockedApi.fetchStudentData.mockResolvedValue(mockStudent);

    const { result } = renderHook(() => useStudent(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedApi.fetchStudentData).toHaveBeenCalledTimes(1);

    // Call refetch
    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedApi.fetchStudentData).toHaveBeenCalledTimes(2);
    expect(result.current.student).toEqual(mockStudent);
  });

  it('should clear error on successful refetch', async () => {
    const mockError = new Error('Network error');

    // First call fails
    mockedApi.fetchStudentData.mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useStudent(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeDefined();

    // Second call succeeds
    mockedApi.fetchStudentData.mockResolvedValue(mockStudent);

    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.error).toBeNull();
    });

    expect(result.current.student).toEqual(mockStudent);
  });
});
