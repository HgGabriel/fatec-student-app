/**
 * useConversations Hook
 *
 * Fetches the messaging roster for the authenticated student: one entry per
 * enrolled subject's professor, pre-loaded even when no message exists yet.
 * Existing message metadata (last message, unread count) is merged server-side.
 *
 * @module hooks/useConversations
 */

import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { Conversation } from '@/types/student';

export interface UseConversationsReturn {
  conversations: Conversation[];
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

/**
 * Fetches the student's pre-loaded conversation roster.
 *
 * @returns Conversations, loading state, error state, and refetch function
 */
export const useConversations = (): UseConversationsReturn => {
  const { data, error, isLoading, refetch } = useQuery<Conversation[], ApiError>({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await api.get('/api/messages/conversations');
      return response.data.conversations ?? [];
    },
    // Override default: keep the roster fresh when returning to the screen
    refetchOnWindowFocus: true,
  });

  const handleRefetch = async () => {
    await refetch();
  };

  return {
    conversations: data ?? [],
    loading: isLoading,
    error: error ?? null,
    refetch: handleRefetch,
  };
};
