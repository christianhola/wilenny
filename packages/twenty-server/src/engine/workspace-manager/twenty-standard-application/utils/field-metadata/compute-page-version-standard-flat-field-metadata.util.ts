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
  args: Omit<CreateStandardFieldArgs<'pageVersion', FieldMetadataType>, 'context'>,
): Partial<Record<AllStandardObjectFieldName<'pageVersion'>, FlatFieldMetadata>> => ({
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

export const buildPageVersionStandardFlatFieldMetadatas = (
  args: Omit<CreateStandardFieldArgs<'pageVersion', FieldMetadataType>, 'context'>,
): Record<AllStandardObjectFieldName<'pageVersion'>, FlatFieldMetadata> => ({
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
          message: `Page this version belongs to`,
          context: 'fieldMetadata.description',
        }),
      ),
      icon: 'IconNotes',
      isNullable: true,
      targetObjectName: 'page',
      targetFieldName: 'pageVersions',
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
  document: createStandardFieldFlatMetadata({
    ...args,
    context: {
      fieldName: 'document',
      type: FieldMetadataType.TEXT,
      label: i18nLabel(
        msg({ message: `Document`, context: 'fieldMetadata.label' }),
      ),
      description: i18nLabel(
        msg({ message: `Serialized page document`, context: 'fieldMetadata.description' }),
      ),
      icon: 'IconFileText',
      isNullable: true,
    },
  }),
}) as Record<AllStandardObjectFieldName<'pageVersion'>, FlatFieldMetadata>;
