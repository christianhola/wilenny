import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

// One user's personal connection to an external app (Notion, Google Drive).
// Tokens always stay encrypted at rest (AES-GCM v2 envelope, same scheme as
// ConnectedAccountEntity) and are scoped to the owning user: every query on
// this table filters by userId + workspaceId, never by workspace alone.
@Entity({ name: 'mcpConnectorAccount', schema: 'core' })
@Unique('UQ_mcpConnectorAccount_workspace_user_app', [
  'workspaceId',
  'userId',
  'appId',
])
@Index('IDX_mcpConnectorAccount_workspace_user', ['workspaceId', 'userId'])
@Check(
  'CHK_mcpConnectorAccount_accessToken_encrypted',
  `"accessToken" LIKE 'enc:v2:%'`,
)
@Check(
  'CHK_mcpConnectorAccount_refreshToken_encrypted',
  `"refreshToken" IS NULL OR "refreshToken" LIKE 'enc:v2:%'`,
)
export class McpConnectorAccountEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  userId: string;

  // Catalog id on the front (for example "notion", "gdrive").
  @Column({ type: 'varchar', nullable: false })
  appId: string;

  @Column({ type: 'varchar', nullable: false })
  accessToken: string;

  @Column({ type: 'varchar', nullable: true })
  refreshToken: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'varchar', array: true, nullable: true })
  grantedScopes: string[] | null;

  @Column({ type: 'varchar', nullable: true })
  providerAccountId: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
