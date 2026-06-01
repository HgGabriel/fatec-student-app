/**
 * useMessages Hook
 *
 * Provides message fetching and operations for 1:1 threads.
 * Wraps API calls for thread retrieval, message creation, and read marking.
 *
 * @module hooks/useMessages
 */

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Message } from '@/types/student';

interface UseMessagesReturn {
  messages: Message[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  sendMessage: (recipientId: string, subjectId: string, content: string) => Promise<void>;
  markAsRead: (messageId: string) => Promise<void>;
}

/**
 * Fetches message thread between authenticated user and another user for a subject.
 *
 * @function useMessages
 * @param {string} withUserId - User ID to fetch thread with
 * @param {string} subjectId - Subject ID for thread context
 * @returns {UseMessagesReturn} Messages, loading state, error, and action functions
 */
export function useMessages(withUserId: string, subjectId: string): UseMessagesReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = async () => {
    if (!withUserId || !subjectId) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/api/messages', {
        params: {
          withUser: withUserId,
          subject: subjectId,
        },
      });
      setMessages(response.data.thread);
    } catch (err: any) {
      const message = err?.data?.message || err?.message || 'Erro ao buscar mensagens';
      setError(message);
      console.error('Error fetching messages:', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [withUserId, subjectId]);

  const sendMessage = async (
    recipientId: string,
    subjectId: string,
    content: string
  ): Promise<void> => {
    try {
      const response = await api.post('/api/messages', {
        recipient: recipientId,
        subject: subjectId,
        content,
      });
      // Add new message to thread
      setMessages((prev) => [...prev, response.data.data]);
    } catch (err: any) {
      const message = err?.data?.message || err?.message || 'Erro ao enviar mensagem';
      setError(message);
      console.error('Error sending message:', message);
      throw new Error(message);
    }
  };

  const markAsRead = async (messageId: string): Promise<void> => {
    try {
      const response = await api.patch(`/api/messages/${messageId}/read`);
      // S14: Backend now returns only { id, readAt } — update local state accordingly
      const { readAt } = response.data.data;
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, readAt } : msg
        )
      );
    } catch (err: any) {
      const message = err.response?.data?.message || 'Erro ao marcar como lida';
      console.error('Error marking as read:', message);
      // Non-blocking: do not set error state
    }
  };

  return {
    messages,
    loading,
    error,
    refetch: fetchMessages,
    sendMessage,
    markAsRead,
  };
}
