import { type ActorMetadata } from 'twenty-shared/types';

import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';

export class PageCommentWorkspaceEntity extends BaseWorkspaceEntity {
  pageId: string | null;
  blockId: string | null;
  parentCommentId: string | null;
  childComments: EntityRelation<any[]>;
  body: string | null;
  status: string | null;
  resolvedByUserId: string | null;
  resolvedAt: Date | null;
  createdBy: ActorMetadata;
  updatedBy: ActorMetadata;
  searchVector: string;
}
