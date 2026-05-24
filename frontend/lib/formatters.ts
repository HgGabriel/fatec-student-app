/**
 * Shared formatters
 *
 * Utility functions for formatting dates, times, etc.
 * Extracted from screen-level code for reuse (N3).
 *
 * @module lib/formatters
 */

/**
 * Formats a date into a human-readable relative time string.
 *
 * @param date - Date to format
 * @returns Formatted time string (e.g., "Agora", "5m atrás", "2d atrás")
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins}m atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  if (diffDays < 7) return `${diffDays}d atrás`;

  return date.toLocaleDateString('pt-BR');
}

/**
 * Formats a message timestamp for display in chat bubbles.
 *
 * @param createdAt - ISO date string
 * @returns Formatted time string (e.g., "14:30", "Ontem", "12 mai")
 */
export function formatMessageTime(createdAt: string): string {
  const date = new Date(createdAt);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Ontem';
  }
  return date.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' });
}
