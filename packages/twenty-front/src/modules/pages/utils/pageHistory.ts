type StoredPageState = {
  scrollY: number;
  anchor: number | null;
};

const storage = new Map<string, StoredPageState>();

export const savePageHistoryState = (
  pageId: string,
  anchor: number | null,
): void => {
  try {
    storage.set(pageId, { scrollY: window.scrollY, anchor });
  } catch {
    // Sin ventana (SSR/pruebas): no pasa nada.
  }
};

export const getPageHistoryState = (
  pageId: string,
): StoredPageState | undefined => storage.get(pageId);
