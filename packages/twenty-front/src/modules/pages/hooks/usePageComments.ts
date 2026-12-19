import {
  PAGE_COMMENT_OBJECT_NAME_SINGULAR,
} from '@/modules/pages/constants/pageBlockTypes';
import { type PageCommentRecord } from '@/modules/pages/types/PageBlockRecord';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useDeleteOneRecord } from '@/object-record/hooks/useDeleteOneRecord';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { useCallback } from 'react';

const COMMENT_FIELDS = {
  id: true,
  pageId: true,
  blockId: true,
  parentCommentId: true,
  body: true,
  status: true,
  resolvedByUserId: true,
  resolvedAt: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true,
} as const;

export const usePageComments = (pageId: string | undefined) => {
  const {
    records: comments,
    loading: isLoadingComments,
    refetch: refetchComments,
  } = useFindManyRecords<PageCommentRecord>({
    objectNameSingular: PAGE_COMMENT_OBJECT_NAME_SINGULAR,
    filter: pageId ? { pageId: { eq: pageId } } : undefined,
    recordGqlFields: COMMENT_FIELDS,
    skip: !pageId,
    limit: 500,
  });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: PAGE_COMMENT_OBJECT_NAME_SINGULAR,
  });
  const { updateOneRecord } = useUpdateOneRecord();
  const { deleteOneRecord } = useDeleteOneRecord({
    objectNameSingular: PAGE_COMMENT_OBJECT_NAME_SINGULAR,
  });

  const createComment = useCallback(
    async (input: {
      body: string;
      blockId?: string | null;
      parentCommentId?: string | null;
    }) => {
      if (!pageId) return;
      await createOneRecord({
        pageId,
        blockId: input.blockId ?? null,
        parentCommentId: input.parentCommentId ?? null,
        body: input.body,
        status: 'open',
      } as Partial<PageCommentRecord>);
      await refetchComments();
    },
    [pageId, createOneRecord, refetchComments],
  );

  const resolveComment = useCallback(
    async (commentId: string, userId: string | null) => {
      await updateOneRecord({
        objectNameSingular: PAGE_COMMENT_OBJECT_NAME_SINGULAR,
        idToUpdate: commentId,
        updateOneRecordInput: {
          status: 'resolved',
          resolvedByUserId: userId,
          resolvedAt: new Date().toISOString(),
        } as Partial<PageCommentRecord>,
      });
      await refetchComments();
    },
    [updateOneRecord, refetchComments],
  );

  const reopenComment = useCallback(
    async (commentId: string) => {
      await updateOneRecord({
        objectNameSingular: PAGE_COMMENT_OBJECT_NAME_SINGULAR,
        idToUpdate: commentId,
        updateOneRecordInput: {
          status: 'open',
          resolvedByUserId: null,
          resolvedAt: null,
        } as Partial<PageCommentRecord>,
      });
      await refetchComments();
    },
    [updateOneRecord, refetchComments],
  );

  const deleteComment = useCallback(
    async (commentId: string) => {
      await deleteOneRecord(commentId);
      await refetchComments();
    },
    [deleteOneRecord, refetchComments],
  );

  return {
    comments: (comments ?? []) as PageCommentRecord[],
    isLoadingComments,
    refetchComments,
    createComment,
    resolveComment,
    reopenComment,
    deleteComment,
  };
};
