import { type ActorMetadata, type RichTextMetadata } from 'twenty-shared/types';

import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type PageWorkspaceEntity } from 'src/modules/page/standard-objects/page.workspace-entity';

export class BlockWorkspaceEntity extends BaseWorkspaceEntity {
  position: number;
  page: EntityRelation<PageWorkspaceEntity> | null;
  pageId: string | null;
  type: string | null;
  content: RichTextMetadata | null;
  createdBy: ActorMetadata;
  updatedBy: ActorMetadata;
  searchVector: string;
}
