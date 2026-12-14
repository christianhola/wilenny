import { createContext, useContext } from 'react';

export type PageEditorContextValue = {
  pageId: string;
  notify: (message: string) => void;
  createSubPage: (options?: { open?: boolean }) => Promise<string | null>;
};

export const PageEditorContext =
  createContext<PageEditorContextValue | null>(null);

export const usePageEditorContext = (): PageEditorContextValue | null =>
  useContext(PageEditorContext);
