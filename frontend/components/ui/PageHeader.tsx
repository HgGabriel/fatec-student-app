import React from 'react';

import { useTopBar } from '@/lib/topBarContext';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Kept for API compatibility; ignored — the unified TopBar always shows user controls. */
  showUserControls?: boolean;
}

/**
 * @deprecated Use `useTopBar({ title, subtitle })` directly.
 * This wrapper publishes the screen's title/subtitle to the global TopBar
 * (rendered in `app/(app)/_layout.tsx`) and renders nothing.
 */
export function PageHeader({ title, subtitle }: PageHeaderProps) {
  useTopBar({ title, subtitle });
  return null;
}
