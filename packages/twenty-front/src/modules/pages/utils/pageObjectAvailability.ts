import {
  BLOCK_OBJECT_NAME_SINGULAR,
  PAGE_COMMENT_OBJECT_NAME_SINGULAR,
  PAGE_OBJECT_NAME_SINGULAR,
  PAGE_VERSION_OBJECT_NAME_SINGULAR,
} from '@/pages/constants/pageObjectNames';

export const PAGE_CORE_OBJECT_NAMES = [
  PAGE_OBJECT_NAME_SINGULAR,
  BLOCK_OBJECT_NAME_SINGULAR,
] as const;

export const PAGE_OPTIONAL_OBJECT_NAMES = [
  PAGE_COMMENT_OBJECT_NAME_SINGULAR,
  PAGE_VERSION_OBJECT_NAME_SINGULAR,
] as const;

export type PageObjectName =
  | (typeof PAGE_CORE_OBJECT_NAMES)[number]
  | (typeof PAGE_OPTIONAL_OBJECT_NAMES)[number];

export const getMissingObjectNames = (
  availableSingularNames: Iterable<string>,
  requiredObjectNames: readonly string[],
): PageObjectName[] => {
  const availableNames = new Set(availableSingularNames);

  return requiredObjectNames.filter(
    (objectName) => !availableNames.has(objectName),
  ) as PageObjectName[];
};

export const getPageObjectAvailability = (
  objectMetadataItems: ReadonlyArray<{ nameSingular: string }>,
) => {
  const availableSingularNames = objectMetadataItems.map(
    (objectMetadataItem) => objectMetadataItem.nameSingular,
  );

  return {
    missingCoreObjects: getMissingObjectNames(
      availableSingularNames,
      PAGE_CORE_OBJECT_NAMES,
    ),
    missingOptionalObjects: getMissingObjectNames(
      availableSingularNames,
      PAGE_OPTIONAL_OBJECT_NAMES,
    ),
  };
};
