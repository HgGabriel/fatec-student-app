import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useConversations } from '../useConversations';
import { api } from '@/lib/api';
import { Conversation } from '@/types/student';

// Mock the API module — the hook calls api.get directly
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn() },
}));

const mockedGet = api.get as jest.Mock;

// Helper to create a QueryClientWrapper (no JSX to support .ts file)
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useConversations Hook', () => {
  const mockConversations: Conversation[] = [
    {
      userId: 'prof2',
      userName: 'Prof. Carlos Souza',
      userEmail: 'carlos@fatec.sp.gov.br',
      subjectId: 'subjC',
      subjectName: 'Cálculo I',
      lastMessage: 'Pode remarcar a P2?',
      lastMessageTime: '2026-05-30T10:00:00.000Z',
      unreadCount: 2,
    },
    {
      userId: 'prof1',
      userName: 'Prof. Ana Silva',
      userEmail: 'ana@fatec.sp.gov.br',
      subjectId: 'subjA',
      subjectName: 'Programação Web',
      lastMessage: '',
      lastMessageTime: null,
      unreadCount: 0,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with loading state and empty list', () => {
    mockedGet.mockImplementation(() => new Promise(() => {})); // never resolves

    const { result } = renderHook(() => useConversations(), { wrapper: createWrapper() });

    expect(result.current.loading).toBe(true);
    expect(result.current.conversations).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should fetch conversations from the correct endpoint', async () => {
    mockedGet.mockResolvedValue({ data: { conversations: mockConversations } });

    const { result } = renderHook(() => useConversations(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockedGet).toHaveBeenCalledWith('/api/messages/conversations');
    expect(result.current.conversations).toEqual(mockConversations);
    expect(result.current.error).toBeNull();
  });

  it('should default to an empty array when response omits conversations', async () => {
    mockedGet.mockResolvedValue({ data: {} });

    const { result } = renderHook(() => useConversations(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.conversations).toEqual([]);
  });

  it('should expose error on fetch failure', async () => {
    mockedGet.mockRejectedValue({ message: 'Erro ao listar conversas', status: 500 });

    const { result } = renderHook(() => useConversations(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.conversations).toEqual([]);
    expect(result.current.error?.message).toBe('Erro ao listar conversas');
  });

  it('should refetch on demand', async () => {
    mockedGet.mockResolvedValue({ data: { conversations: mockConversations } });

    const { result } = renderHook(() => useConversations(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockedGet).toHaveBeenCalledTimes(1);

    await result.current.refetch();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });
});
