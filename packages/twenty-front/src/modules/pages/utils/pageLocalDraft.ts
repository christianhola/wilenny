import { type PageBlockDraft } from '@/pages/utils/pageDocument';

export type PageLocalDraft = {
  drafts: PageBlockDraft[];
  savedAt: number;
};

const LOCAL_DRAFT_PREFIX = 'wilenny-page-draft-';

export const saveLocalPageDraft = (pageId: string, drafts: PageBlockDraft[]): void => {
  try {
    const payload: PageLocalDraft = { drafts, savedAt: Date.now() };
    window.localStorage.setItem(
      `${LOCAL_DRAFT_PREFIX}${pageId}`,
      JSON.stringify(payload),
    );
  } catch {
    // localStorage no disponible o lleno: el guardado en servidor sigue.
  }
};

export const readLocalPageDraft = (pageId: string): PageLocalDraft | null => {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_DRAFT_PREFIX}${pageId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PageLocalDraft;
    if (!Array.isArray(parsed.drafts) || typeof parsed.savedAt !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const clearLocalPageDraft = (pageId: string): void => {
  try {
    window.localStorage.removeItem(`${LOCAL_DRAFT_PREFIX}${pageId}`);
  } catch {
    // Sin almacenamiento local: nada que borrar.
  }
};
