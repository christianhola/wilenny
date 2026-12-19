import { useCallback, useState } from 'react';

export type PageVersion = {
  id: string;
  createdAt: string;
  author: string;
  document: string;
};

const storageKey = (pageId: string) => `wilenny-page-versions:${pageId}`;

export const usePageVersionHistory = (pageId: string) => {
  const [versions, setVersions] = useState<PageVersion[]>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(pageId));
      return raw ? (JSON.parse(raw) as PageVersion[]) : [];
    } catch {
      return [];
    }
  });

  const persist = (next: PageVersion[]) => {
    setVersions(next);
    try {
      window.localStorage.setItem(storageKey(pageId), JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  };

  const saveVersion = useCallback(
    (document: string, author: string) => {
      const next: PageVersion[] = [
        {
          id: `${Date.now()}`,
          createdAt: new Date().toISOString(),
          author,
          document,
        },
        ...versions,
      ].slice(0, 20);
      persist(next);
    },
    [versions],
  );

  const removeVersion = useCallback(
    (id: string) => {
      persist(versions.filter((version) => version.id !== id));
    },
    [versions],
  );

  return { versions, saveVersion, removeVersion };
};
```
Now integrate in PageEditor. Need author. Use `useAtomStateValue(currentUserState.atom)` and `currentWorkspaceMemberState`. Let's import. Add `import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';` and `import { currentUserState } from '@/auth/states/currentUserState';`. Then `const currentUser = useAtomStateValue(currentUserState.atom);`. Author = currentUser?.email ?? 'You'.

In flushPendingSave success, after save, call saveVersion with JSON.stringify(drafts? or document). We need document. We have `getStorableEditorDocument(editor)` earlier. But flushPendingSave may not have editor? It does. Let's add version save there. However flushPendingSave is called often; we don't want 20 versions per save. We can save only if content changed since last version. Keep `lastVersionDocumentRef` and compare. Let's add ref. In flushPendingSave success, after persist, compute docString = JSON.stringify(getStorableEditorDocument(editor)); if different from lastVersionDocumentRef, saveVersion and update ref. But flushPendingSave called every 800ms while typing; we'd save a version every successful save. That's okay but could be many. Better save on blur or after idle 30s? The user says "al guardar la página (o al menos cada cierto tiempo)". Saving on each successful flush is "al guardar". We'll do that but throttle by comparing doc; if same, skip. While typing, content changes, so each flush saves a version. Could be many versions but cap 20. Fine.

Add state `isVersionHistoryOpen`. Add button in header actions. Render a simple panel.

Let's implement UI. We'll add a button "History" (LightIconButton with IconHistory if available). Check icon.<|end|><|start|>start<|channel|><|start|><|start|>assistant to=code_search<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="pattern">
IconHistory