import {
  BLOCK_OBJECT_NAME_SINGULAR,
  PAGE_OBJECT_NAME_SINGULAR,
} from '@/pages/constants/pageBlockTypes';
import {
  type BlockRecord,
  type PageRecord,
} from '@/pages/types/PageBlockRecord';
import {
  areBlockDraftsEqual,
  areTiptapBlockContentsEqual,
  type PageBlockDraft,
} from '@/pages/utils/pageDocument';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useDeleteOneRecord } from '@/object-record/hooks/useDeleteOneRecord';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { gql } from '@apollo/client';
import { useCallback, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

const PAGE_FIELDS = {
  id: true,
  title: true,
  icon: true,
  coverImageUrl: true,
  coverPosition: true,
  isLocked: true,
  parentPageId: true,
  position: true,
  createdAt: true,
  updatedAt: true,
} as const;

const BLOCK_FIELDS = {
  id: true,
  pageId: true,
  type: true,
  content: {
    blocknote: true,
    markdown: true,
    tiptap: true,
  },
  position: true,
  createdAt: true,
  updatedAt: true,
} as const;

const FETCH_PAGE_BLOCKS_QUERY = gql`
  query FetchPageBlocksForPersist($pageId: UUID!) {
    blocks(
      filter: { pageId: { eq: $pageId } }
      first: 500
      orderBy: [{ position: AscNullsLast }, { createdAt: AscNullsLast }]
    ) {
      edges {
        node {
          id
          pageId
          type
          position
          createdAt
          updatedAt
          content {
            blocknote
            markdown
            tiptap
          }
        }
      }
    }
  }
`;

export const usePages = () => {
  const {
    records: pages,
    loading: isLoadingPages,
    error: pagesError,
    refetch: refetchPages,
  } = useFindManyRecords<PageRecord>({
    objectNameSingular: PAGE_OBJECT_NAME_SINGULAR,
    recordGqlFields: PAGE_FIELDS,
    limit: 500,
  });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: PAGE_OBJECT_NAME_SINGULAR,
  });
  const { updateOneRecord } = useUpdateOneRecord();
  const { deleteOneRecord: deletePageRecord } = useDeleteOneRecord({
    objectNameSingular: PAGE_OBJECT_NAME_SINGULAR,
  });

  const createPage = useCallback(
    async (
      parentPageId?: string | null,
      extra?: Partial<PageRecord>,
    ) => {
      const created = (await createOneRecord({
        title: '',
        icon: null,
        coverImageUrl: null,
        coverPosition: null,
        isLocked: false,
        parentPageId: parentPageId ?? null,
        position: 'last',
        ...extra,
      } as Partial<PageRecord>)) as PageRecord;
      await refetchPages();
      return created;
    },
    [createOneRecord, refetchPages],
  );

  const updatePage = useCallback(
    async (
      pageId: string,
      input: Partial<
        Pick<
          PageRecord,
          | 'title'
          | 'icon'
          | 'coverImageUrl'
          | 'coverPosition'
          | 'isLocked'
          | 'parentPageId'
        >
      >,
    ) => {
      await updateOneRecord({
        objectNameSingular: PAGE_OBJECT_NAME_SINGULAR,
        idToUpdate: pageId,
        updateOneRecordInput: input,
      });
      await refetchPages();
    },
    [updateOneRecord, refetchPages],
  );

  const deletePage = useCallback(
    async (pageId: string) => {
      await deletePageRecord(pageId);
      await refetchPages();
    },
    [deletePageRecord, refetchPages],
  );

  return {
    pages: pages as PageRecord[],
    isLoadingPages,
    pagesError,
    refetchPages,
    createPage,
    updatePage,
    deletePage,
  };
};

export const normalizeBlockContent = (content: unknown): {
  blocknote: string | null;
  markdown: string | null;
  tiptap: string | null;
} => {
  if (!content || typeof content !== 'object') {
    return { blocknote: null, markdown: null, tiptap: null };
  }
  const record = content as Record<string, unknown>;
  const toText = (value: unknown): string | null =>
    typeof value === 'string' ? value : value == null ? null : JSON.stringify(value);
  return {
    blocknote: toText(record.blocknote),
    markdown: toText(record.markdown),
    tiptap: toText(record.tiptap),
  };
};

export const useBlocksForPage = (pageId: string | undefined) => {
  const {
    records: blocks,
    loading: isLoadingBlocks,
    refetch: refetchBlocks,
  } = useFindManyRecords<BlockRecord>({
    objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
    filter: pageId ? { pageId: { eq: pageId } } : undefined,
    recordGqlFields: BLOCK_FIELDS,
    fetchPolicy: 'network-only',
    orderBy: [{ position: 'AscNullsLast' }, { createdAt: 'AscNullsLast' }],
    skip: !pageId,
    limit: 500,
  });
  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
  });
  return {
    blocks: blocks as BlockRecord[],
    isLoadingBlocks,
    refetchBlocks,
    createBlock: createOneRecord,
  };
};

export const usePageBlocks = (pageId: string | undefined) => {
  const {
    records: blocks,
    loading: isLoadingBlocks,
    error: blocksError,
    refetch: refetchBlocks,
  } = useFindManyRecords<BlockRecord>({
    objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
    filter: pageId ? { pageId: { eq: pageId } } : undefined,
    recordGqlFields: BLOCK_FIELDS,
    fetchPolicy: 'network-only',
    orderBy: [{ position: 'AscNullsLast' }, { createdAt: 'AscNullsLast' }],
    skip: !pageId,
    limit: 500,
  });

  const apolloCoreClient = useApolloCoreClient();
  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
  });
  const { updateOneRecord } = useUpdateOneRecord();
  const { deleteOneRecord } = useDeleteOneRecord({
    objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
  });

  const savingRef = useRef(false);
  const pendingRef = useRef<PageBlockDraft[] | null>(null);
  const pendingWaitersRef = useRef<Array<() => void>>([]);
  const blockedByConflictRef = useRef(false);

  const fetchStoredBlocks = useCallback(async (): Promise<BlockRecord[]> => {
    if (!pageId) return [];
    const result = await apolloCoreClient.query({
      query: FETCH_PAGE_BLOCKS_QUERY,
      variables: { pageId } as never,
      fetchPolicy: 'network-only',
    });
    const edges =
      (result.data as { blocks?: { edges?: unknown[] } } | undefined)?.blocks
        ?.edges ?? [];
    return edges
      .map((edge) => {
        const node = (
          edge as {
            node: {
              id: string;
              pageId: string;
              type: string | null;
              position: number | null;
              createdAt?: string;
              updatedAt?: string;
              content: unknown;
            };
          }
        ).node;
        return {
          ...node,
          content: normalizeBlockContent(node.content),
        } as unknown as BlockRecord;
      })
      .sort((a, b) => {
        const posA = (a as { position?: number | null }).position ?? Number.MAX_SAFE_INTEGER;
        const posB = (b as { position?: number | null }).position ?? Number.MAX_SAFE_INTEGER;
        if (posA !== posB) return posA - posB;
        const createdA = String((a as { createdAt?: string }).createdAt ?? '');
        const createdB = String((b as { createdAt?: string }).createdAt ?? '');
        return createdA.localeCompare(createdB);
      });
  }, [pageId, apolloCoreClient]);

  // Marca máxima de los bloques tal como están en el servidor (la más
  // reciente de todas las filas). Guardar bloques no toca el `updatedAt`
  // de la página, así que el conflicto se compara contra esta marca.
  const latestServerUpdatedAt = useCallback(
    async (): Promise<string | null> => {
      if (!pageId) return null;
      const serverBlocks = await fetchStoredBlocks();
      let latest: string | null = null;
      for (const block of serverBlocks) {
        const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
        if (updatedAt && (latest === null || updatedAt > latest)) {
          latest = updatedAt;
        }
      }
      return latest;
    },
    [pageId, fetchStoredBlocks],
  );

  const applyDrafts = useCallback(
    async (currentDrafts: PageBlockDraft[], existingBlocks: BlockRecord[]): Promise<void> => {
      if (areBlockDraftsEqual(existingBlocks, currentDrafts)) {
        return;
      }
      // Match drafts to existing rows by exact content first: the rows
      // come back ordered by `position`, which does not always follow
      // the document order (e.g. after a "Turn into" edit), and matching
      // purely by index would update the wrong row and create duplicates.
      const usedIds = new Set<string>();
      const matchedIds: (string | null)[] = currentDrafts.map((draft) => {
        const exact = existingBlocks.find(
          (block) =>
            !usedIds.has(block.id) &&
            block.type === draft.type &&
            areTiptapBlockContentsEqual(
              block.content?.tiptap,
              draft.content.tiptap,
            ),
        );
        if (exact) {
          usedIds.add(exact.id);
          return exact.id;
        }
        return null;
      });
      const leftoverBlocks = existingBlocks.filter(
        (block) => !usedIds.has(block.id),
      );

      for (let index = 0; index < currentDrafts.length; index++) {
        const draft = currentDrafts[index];
        const nextPosition = (index + 1) * 1000;
        if (matchedIds[index]) {
          await updateOneRecord({
            objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
            idToUpdate: matchedIds[index] as string,
            updateOneRecordInput: {
              type: draft.type,
              content: draft.content,
              position: nextPosition,
            } as Partial<BlockRecord>,
          });
          continue;
        }
        const leftover = leftoverBlocks.shift();
        if (leftover) {
          await updateOneRecord({
            objectNameSingular: BLOCK_OBJECT_NAME_SINGULAR,
            idToUpdate: leftover.id,
            updateOneRecordInput: {
              type: draft.type,
              content: draft.content,
              position: nextPosition,
            } as Partial<BlockRecord>,
          });
          usedIds.add(leftover.id);
        } else {
          await createOneRecord({
            pageId,
            type: draft.type,
            content: draft.content,
            position: nextPosition,
          } as Partial<BlockRecord>);
        }
      }

      for (const leftover of leftoverBlocks) {
        await deleteOneRecord(leftover.id);
      }
    },
    [pageId, createOneRecord, updateOneRecord, deleteOneRecord],
  );

  /**
   * Persiste los borradores. Un solo guardado en vuelo por página: los
   * cambios que llegan mientras uno está en curso se encolan como el
   * estado más reciente. Si `knownUpdatedAt` está y el servidor tiene uno
   * mayor, lanza un error con `code: 'PAGE_SAVE_CONFLICT'` sin escribir.
   * Devuelve una promesa que se resuelve cuando el guardado termina
   * (incluidos los encolados), para poder esperar antes de navegar.
   */
  const persistDrafts = useCallback(
    (
      drafts: PageBlockDraft[],
      options?: { knownUpdatedAt?: string | null; force?: boolean },
    ): Promise<void> => {
      if (!pageId) return Promise.resolve();
      pendingRef.current = drafts;
      const run = async (): Promise<void> => {
        if (savingRef.current) {
          await new Promise<void>((resolve) => {
            pendingWaitersRef.current.push(resolve);
          });
          if (pendingRef.current === null) return;
        }
        if (blockedByConflictRef.current && !options?.force) {
          throw Object.assign(new Error('Page save blocked by conflict'), {
            code: 'PAGE_SAVE_CONFLICT',
          });
        }
        savingRef.current = true;
        try {
          let firstIteration = true;
          while (pendingRef.current) {
            const currentDrafts = pendingRef.current;
            pendingRef.current = null;

            const shouldCheckConflict =
              firstIteration && !options?.force && options?.knownUpdatedAt;
            firstIteration = false;
            if (shouldCheckConflict) {
              const serverUpdatedAt = await latestServerUpdatedAt();
              if (
                serverUpdatedAt &&
                serverUpdatedAt > options.knownUpdatedAt
              ) {
                blockedByConflictRef.current = true;
                throw Object.assign(new Error('Page changed on the server'), {
                  code: 'PAGE_SAVE_CONFLICT',
                });
              }
            }

            const existingBlocks = await fetchStoredBlocks();
            await applyDrafts(currentDrafts, existingBlocks);
          }
        } finally {
          savingRef.current = false;
          const waiters = pendingWaitersRef.current;
          pendingWaitersRef.current = [];
          waiters.forEach((resolve) => resolve());
        }
      };
      return run();
    },
    [pageId, fetchStoredBlocks, applyDrafts, latestServerUpdatedAt],
  );

  const clearConflictBlock = useCallback(() => {
    blockedByConflictRef.current = false;
  }, []);

  return {
    blocks: blocks as BlockRecord[],
    isLoadingBlocks,
    blocksError,
    refetchBlocks,
    persistDrafts,
    clearConflictBlock,
    fetchStoredBlocks,
    refetchBlocks,
  };
};
