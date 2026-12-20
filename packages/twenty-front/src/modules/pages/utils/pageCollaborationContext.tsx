import { usePageComments } from '@/pages/hooks/usePageComments';
import { usePageVersions } from '@/pages/hooks/usePageVersions';
import { type PageCommentRecord, type PageVersionRecord } from '@/pages/types/PageBlockRecord';
import { createContext, type ReactNode, useContext } from 'react';

type PageVersionsContextValue = {
  versions: PageVersionRecord[];
  isLoadingVersions: boolean;
  saveVersion: (document: string) => Promise<void>;
};

type PageCommentsContextValue = {
  comments: PageCommentRecord[];
  isLoadingComments: boolean;
  createComment: (input: {
    body: string;
    blockId?: string | null;
    parentCommentId?: string | null;
  }) => Promise<void>;
  resolveComment: (commentId: string, userId: string | null) => Promise<void>;
  reopenComment: (commentId: string) => Promise<void>;
};

const noop = async () => {};

const EMPTY_VERSIONS: PageVersionsContextValue = {
  versions: [],
  isLoadingVersions: false,
  saveVersion: noop,
};

const EMPTY_COMMENTS: PageCommentsContextValue = {
  comments: [],
  isLoadingComments: false,
  createComment: noop,
  resolveComment: noop,
  reopenComment: noop,
};

const PageVersionsContext =
  createContext<PageVersionsContextValue>(EMPTY_VERSIONS);
const PageCommentsContext =
  createContext<PageCommentsContextValue>(EMPTY_COMMENTS);

const PageVersionsReadyProvider = ({
  pageId,
  children,
}: {
  pageId: string;
  children: ReactNode;
}) => {
  const value = usePageVersions(pageId);
  return (
    <PageVersionsContext.Provider value={value}>
      {children}
    </PageVersionsContext.Provider>
  );
};

const PageCommentsReadyProvider = ({
  pageId,
  children,
}: {
  pageId: string;
  children: ReactNode;
}) => {
  const value = usePageComments(pageId);
  return (
    <PageCommentsContext.Provider value={value}>
      {children}
    </PageCommentsContext.Provider>
  );
};

export const PageVersionsProvider = ({
  pageId,
  available,
  children,
}: {
  pageId: string;
  available: boolean;
  children: ReactNode;
}) => {
  if (!available) {
    return (
      <PageVersionsContext.Provider value={EMPTY_VERSIONS}>
        {children}
      </PageVersionsContext.Provider>
    );
  }

  return (
    <PageVersionsReadyProvider pageId={pageId}>
      {children}
    </PageVersionsReadyProvider>
  );
};

export const PageCommentsProvider = ({
  pageId,
  available,
  children,
}: {
  pageId: string;
  available: boolean;
  children: ReactNode;
}) => {
  if (!available) {
    return (
      <PageCommentsContext.Provider value={EMPTY_COMMENTS}>
        {children}
      </PageCommentsContext.Provider>
    );
  }

  return (
    <PageCommentsReadyProvider pageId={pageId}>
      {children}
    </PageCommentsReadyProvider>
  );
};

export const usePageVersionsContext = () => useContext(PageVersionsContext);
export const usePageCommentsContext = () => useContext(PageCommentsContext);
