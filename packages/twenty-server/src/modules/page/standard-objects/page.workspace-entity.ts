import { type ActorMetadata } from 'twenty-shared/types';

import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type BlockWorkspaceEntity } from 'src/modules/page/standard-objects/block.workspace-entity';

export class PageWorkspaceEntity extends BaseWorkspaceEntity {
  position: number;
  title: string | null;
  icon: string | null;
  coverImageUrl: string | null;
  coverPosition: number | null;
  isLocked: boolean;
  parentPage: EntityRelation<PageWorkspaceEntity> | null;
  parentPageId: string | null;
  subPages: EntityRelation<PageWorkspaceEntity[]>;
  blocks: EntityRelation<BlockWorkspaceEntity[]>;
  pageComments: EntityRelation<any[]>;
  pageVersions: EntityRelation<any[]>;
  createdBy: ActorMetadata;
  updatedBy: ActorMetadata;
  searchVector: string;
}
