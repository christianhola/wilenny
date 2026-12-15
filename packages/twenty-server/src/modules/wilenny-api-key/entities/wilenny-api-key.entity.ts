import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

// Wilenny API keys (pieza 11b). An opaque secret handed to a program or
// integration so it can use the workspace data.
//
// Rules baked into this table:
// - The plaintext key is shown ONCE at creation and never stored. Only
//   its SHA-256 hash (keyHash) and a short visible prefix (keyPrefix,
//   e.g. "wlny_Ab3dEf7h") are kept.
// - A key is born at level 1 (read-only). Levels 2 and 3 require an
//   explicit change through the update endpoint and are recorded in the
//   server log (see WilennyApiKeyService).
// - A key never grants more than its owner (userId): every read/write is
//   scoped by (workspaceId, userId), and validation resolves the owner so
//   callers can apply the owner's own permissions instead of the key's.
@Entity({ name: 'wilennyApiKey', schema: 'core' })
@Index('IDX_wilennyApiKey_workspace_user', ['workspaceId', 'userId'])
@Index('IDX_wilennyApiKey_workspace_keyPrefix', ['workspaceId', 'keyPrefix'])
export class WilennyApiKeyEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  userId: string;

  @Column({ type: 'varchar', nullable: false })
  name: string;

  // Visible prefix of the plaintext key, shown in lists so the owner can
  // recognise a key without seeing the secret again.
  @Column({ type: 'varchar', nullable: false })
  keyPrefix: string;

  // SHA-256 hex digest of the full plaintext key. Unique per workspace.
  @Column({ type: 'varchar', nullable: false })
  keyHash: string;

  // Permission level: 1 = read-only, 2 = read + write data,
  // 3 = read + write data + sensitive settings operations.
  @Column({ type: 'integer', nullable: false, default: 1 })
  permissionLevel: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
