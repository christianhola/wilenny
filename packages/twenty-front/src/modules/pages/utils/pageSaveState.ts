export type PageSaveStatus =
  | 'idle'
  | 'dirty'
  | 'saving'
  | 'saved'
  | 'error'
  | 'conflict';

export type PageSaveState = {
  status: PageSaveStatus;
  lastSavedAt: number | null;
  retryCount: number;
};

/* Retrasos del reintento automático tras un error de guardado. */
export const PAGE_SAVE_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000] as const;

export const PAGE_SAVE_MAX_AUTOMATIC_RETRIES = PAGE_SAVE_RETRY_DELAYS_MS.length;

/* "Guardado hace 2 min" / "Guardado hace 1 h" a partir de una marca. */
export const formatSavedAgo = (
  timestamp: number,
  labels: { justNow: string; minutesAgo: (count: number) => string; hoursAgo: (count: number) => string },
): string => {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 45) return labels.justNow;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return labels.minutesAgo(Math.max(minutes, 1));
  return labels.hoursAgo(Math.floor(minutes / 60));
};
