import { msg } from '@lingui/core/macro';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';
import {
  DateDisplayFormat,
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type AllStandardObjectFieldName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-field-name.type';
import {
  type CreateStandardFieldArgs,
  createStandardFieldFlatMetadata,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/field-metadata/create-standard-field-flat-metadata.util';
import { createStandardRelationFieldFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/field-metadata/create-standard-relation-field-flat-metadata.util';

const buildSystemFields = (
  args: Omit<CreateStandardFieldArgs<'page', FieldMetadataType>, 'context'>,
): Partial<Record<AllStandardObjectFieldName<'page'>, FlatFieldMetadata>> => ({
  id: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'id',
      type: FieldMetadataType.UUID,
      label: i18nLabel(msg({ message: `ID`, context: 'fieldMetadata.label' })),
      description: i18nLabel(
        msg({ message: `ID`, context: 'fieldMetadata.description' }),
      ),
      icon: 'Icon123',
      isSystem: true,
      isNullable: false,
      isUIEditable: false,
      defaultValue: 'uuid',
    },
  }),
  createdAt: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'createdAt',
      type: FieldMetadataType.DATE_TIME,
      label: i18nLabel(
        msg({ message: `Creation date`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Creation date`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconCalendar',
      isSystem: true,
      isNullable: false,
      isUIEditable: false,
      defaultValue: 'now',
      settings: {
        displayFormat: DateDisplayFormat.RELATIVE,
      },
    },
  }),
  updatedAt: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'updatedAt',
      type: FieldMetadataType.DATE_TIME,
      label: i18nLabel(
        msg({ message: `Last update`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Last time the record was changed`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconCalendarClock',
      isSystem: true,
      isNullable: false,
      isUIEditable: false,
      defaultValue: 'now',
      settings: {
        displayFormat: DateDisplayFormat.RELATIVE,
      },
    },
  }),
  deletedAt: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'deletedAt',
      type: FieldMetadataType.DATE_TIME,
      label: i18nLabel(
        msg({ message: `Deleted at`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Date when the record was deleted`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconCalendarMinus',
      isSystem: true,
      isNullable: true,
      isUIEditable: false,
      settings: {
        displayFormat: DateDisplayFormat.RELATIVE,
      },
    },
  }),
  position: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'position',
      type: FieldMetadataType.POSITION,
      label: i18nLabel(
        msg({ message: `Position`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Page record position`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconHierarchy2',
      isSystem: true,
      isNullable: false,
      defaultValue: 0,
    },
  }),
  createdBy: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'createdBy',
      type: FieldMetadataType.ACTOR,
      label: i18nLabel(
        msg({ message: `Created by`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `The creator of the record`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconCreativeCommonsSa',
      isSystem: true,
      isUIEditable: false,
      isNullable: false,
      defaultValue: {
        source: "'MANUAL'",
        name: "'System'",
        workspaceMemberId: null,
      },
    },
  }),
  updatedBy: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'updatedBy',
      type: FieldMetadataType.ACTOR,
      label: i18nLabel(
        msg({ message: `Updated by`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `The workspace member who last updated the record`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconUserCircle',
      isSystem: true,
      isUIEditable: false,
      isNullable: false,
      defaultValue: {
        source: "'MANUAL'",
        name: "'System'",
        workspaceMemberId: null,
      },
    },
  }),
  searchVector: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'searchVector',
      type: FieldMetadataType.TS_VECTOR,
      label: i18nLabel(
        msg({ message: `Search vector`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Field used for full-text search`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconUser',
      isSystem: true,
      isNullable: true,
    },
  }),
});

export const buildPageStandardFlatFieldMetadatas = (
  args: Omit<CreateStandardFieldArgs<'page', FieldMetadataType>, 'context'>,
): Record<AllStandardObjectFieldName<'page'>, FlatFieldMetadata> => ({
  ...buildSystemFields(args),
  title: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'title',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Title`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page title`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconNotes',
      isNullable: true,
    },
  }),
  icon: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'icon',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Icon`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page icon`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconMoodSmile',
      isNullable: true,
    },
  }),
  coverImageUrl: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'coverImageUrl',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Cover image URL`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page cover image URL`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconPhoto',
      isNullable: true,
    },
  }),
  coverPosition: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'coverPosition',
      type: FieldMetadataType.NUMBER,
      label: i18nLabel(
        msg({ message: `Cover position`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page cover vertical position in percent`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconPhoto',
      isNullable: true,
    },
  }),
  isLocked: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'isLocked',
      type: FieldMetadataType.BOOLEAN,
      label: i18nLabel(
        msg({ message: `Locked`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Whether the page is locked (read-only)`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconLock',
      isNullable: false,
      defaultValue: false,
    },
  }),
  parentPage: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'parentPage',
      label: i18nLabel(
        msg({ message: `Parent page`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Parent page of this page`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconArrowUpRight',
      isNullable: true,
      targetObjectName: 'page',
      targetFieldName: 'subPages',
      settings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: RelationOnDeleteAction.SET_NULL,
        joinColumnName: 'parentPageId',
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  subPages: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'subPages',
      label: i18nLabel(
        msg({ message: `Sub pages`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Sub pages`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconArrowUpRight',
      isNullable: true,
      targetObjectName: 'page',
      targetFieldName: 'parentPage',
      settings: {
        relationType: RelationType.ONE_TO_MANY,
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  pageComments: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'pageComments',
      label: i18nLabel(
        msg({ message: `Page comments`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page comments`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconMessage',
      isNullable: true,
      targetObjectName: 'pageComment',
      targetFieldName: 'page',
      settings: {
        relationType: RelationType.ONE_TO_MANY,
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  pageVersions: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'pageVersions',
      label: i18nLabel(
        msg({ message: `Page versions`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page versions`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconHistory',
      isNullable: true,
      targetObjectName: 'pageVersion',
      targetFieldName: 'page',
      settings: {
        relationType: RelationType.ONE_TO_MANY,
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  blocks: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'blocks',
      label: i18nLabel(
        msg({ message: `Blocks`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Page blocks`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconArrowUpRight',
      isNullable: true,
      targetObjectName: 'block',
      targetFieldName: 'page',
      settings: {
        relationType: RelationType.ONE_TO_MANY,
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
}) as Record<AllStandardObjectFieldName<'page'>, FlatFieldMetadata>;
