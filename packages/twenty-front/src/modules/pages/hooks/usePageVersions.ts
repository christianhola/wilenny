import {
  PAGE_VERSION_OBJECT_NAME_SINGULAR,
} from '@/modules/pages/constants/pageBlockTypes';
import { type PageVersionRecord } from '@/modules/pages/types/PageBlockRecord';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useCallback } from 'react';

const VERSION_FIELDS = {
  id: true,
  pageId: true,
  document: true,
  createdAt: true,
  createdBy: true,
} as const;

export const usePageVersions = (pageId: string | undefined) => {
  const {
    records: versions,
    loading: isLoadingVersions,
    refetch: refetchVersions,
  } = useFindManyRecords<PageVersionRecord>({
    objectNameSingular: PAGE_VERSION_OBJECT_NAME_SINGULAR,
    filter: pageId ? { pageId: { eq: pageId } } : undefined,
    recordGqlFields: VERSION_FIELDS,
    skip: !pageId,
    limit: 50,
  });

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: PAGE_VERSION_OBJECT_NAME_SINGULAR,
  });

  const saveVersion = useCallback(
    async (document: string) => {
      if (!pageId) return;
      await createOneRecord({
        pageId,
        document,
      } as Partial<PageVersionRecord>);
      await refetchVersions();
    },
    [pageId, createOneRecord, refetchVersions],
  );

  return {
    versions: ((versions ?? []) as PageVersionRecord[]).sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')),
    ),
    isLoadingVersions,
    refetchVersions,
    saveVersion,
  };
};
