import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'userInstalledItem', schema: 'core' })
@Index('IDX_userInstalledItem_workspace_user_item', ['workspaceId', 'userId', 'catalogItemId'], {
  unique: true,
})
export class UserInstalledItemEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  userId: string;

  @Column({ type: 'uuid', nullable: false })
  catalogItemId: string;

  @Column({ type: 'boolean', nullable: false, default: true })
  installed: boolean;

  @Column({ type: 'boolean', nullable: false, default: true })
  enabled: boolean;

  @Column({ type: 'varchar', nullable: false, default: 'none' })
  authType: string;

  @Column({ type: 'varchar', nullable: false, default: 'not_required' })
  connectionStatus: string;

  @Column({ type: 'text', nullable: true })
  encryptedApiKey: string | null;

  @Column({ type: 'text', nullable: true })
  lastError: string | null;

  @Column({ type: 'varchar', nullable: true })
  installedCommitSha: string | null;

  @Column({ type: 'timestamptz', nullable: false, default: () => 'now()' })
  installedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}