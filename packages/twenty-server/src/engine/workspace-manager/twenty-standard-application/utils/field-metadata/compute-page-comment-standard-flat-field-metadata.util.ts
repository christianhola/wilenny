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
  args: Omit<CreateStandardFieldArgs<'pageComment', FieldMetadataType>, 'context'>,
): Partial<Record<AllStandardObjectFieldName<'pageComment'>, FlatFieldMetadata>> => ({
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

export const buildPageCommentStandardFlatFieldMetadatas = (
  args: Omit<CreateStandardFieldArgs<'pageComment', FieldMetadataType>, 'context'>,
): Record<AllStandardObjectFieldName<'pageComment'>, FlatFieldMetadata> => ({
  ...buildSystemFields(args),
  page: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'page',
      label: i18nLabel(
        msg({ message: `Page`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Page this comment belongs to`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconNotes',
      isNullable: true,
      targetObjectName: 'page',
      targetFieldName: 'pageComments',
      settings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: RelationOnDeleteAction.SET_NULL,
        joinColumnName: 'pageId',
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  blockId: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'blockId',
      type: FieldMetadataType.UUID,
      label: i18nLabel(
        msg({ message: `Block id`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Block this comment is attached to`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconList',
      isNullable: true,
    },
  }),
  parentComment: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'parentComment',
      label: i18nLabel(
        msg({ message: `Parent comment`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `Parent comment for threading`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconMessage',
      isNullable: true,
      targetObjectName: 'pageComment',
      targetFieldName: 'childComments',
      settings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: RelationOnDeleteAction.SET_NULL,
        joinColumnName: 'parentCommentId',
      },
    },
    standardObjectMetadataRelatedEntityIds:
      args.standardObjectMetadataRelatedEntityIds,
    dependencyFlatEntityMaps: args.dependencyFlatEntityMaps,
    twentyStandardApplicationId: args.twentyStandardApplicationId,
    now: args.now,
  }),
  body: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'body',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Body`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Comment body`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconFileText',
      isNullable: true,
    },
  }),
  status: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'status',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Status`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `open or resolved`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconCheck',
      isNullable: false,
      defaultValue: "'open'",
    },
  }),
  resolvedByUserId: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'resolvedByUserId',
      type: FieldMetadataType.UUID,
      label: i18nLabel(
        msg({ message: `Resolved by user id`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `User who resolved the comment`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconUser',
      isNullable: true,
    },
  }),
  childComments: createStandardRelationFieldFlatMetadata({
    objectName: args.objectName,
    workspaceId: args.workspaceId,
    context: {
      type: FieldMetadataType.RELATION,
      morphId: null,
      fieldName: 'childComments',
      label: i18nLabel(
        msg({ message: `Child comments`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Replies`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconMessage',
      isNullable: true,
      targetObjectName: 'pageComment',
      targetFieldName: 'parentComment',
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
  resolvedAt: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'resolvedAt',
      type: FieldMetadataType.DATE_TIME,
      label: i18nLabel(
        msg({ message: `Resolved at`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({
          message: `When the comment was resolved`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconCalendar',
      isNullable: true,
      settings: {
        displayFormat: DateDisplayFormat.RELATIVE,
      },
    },
  }),
}) as Record<AllStandardObjectFieldName<'pageComment'>, FlatFieldMetadata>;
