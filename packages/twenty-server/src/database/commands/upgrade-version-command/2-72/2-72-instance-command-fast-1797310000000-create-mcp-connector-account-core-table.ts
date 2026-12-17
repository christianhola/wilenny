import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

// Backs McpConnectorAccountEntity (src/modules/mcp-connectors). One row per
// (workspace, user, appId); the CHECK constraints keep both tokens as
// AES-GCM v2 ciphertext, never plaintext.
@RegisteredInstanceCommand('2.72.0', 1797310000000)
export class CreateMcpConnectorAccountCoreTableFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE "core"."mcpConnectorAccount" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "workspaceId" uuid NOT NULL, "userId" uuid NOT NULL, "appId" character varying NOT NULL, "accessToken" character varying NOT NULL, "refreshToken" character varying, "expiresAt" TIMESTAMP WITH TIME ZONE, "grantedScopes" character varying array, "providerAccountId" character varying, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_mcpConnectorAccount" PRIMARY KEY ("id"), CONSTRAINT "CHK_mcpConnectorAccount_accessToken_encrypted" CHECK ("accessToken" LIKE \'enc:v2:%\'), CONSTRAINT "CHK_mcpConnectorAccount_refreshToken_encrypted" CHECK ("refreshToken" IS NULL OR "refreshToken" LIKE \'enc:v2:%\'))',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "UQ_mcpConnectorAccount_workspace_user_app" ON "core"."mcpConnectorAccount" ("workspaceId", "userId", "appId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_mcpConnectorAccount_workspace_user" ON "core"."mcpConnectorAccount" ("workspaceId", "userId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."mcpConnectorAccount" ADD CONSTRAINT "FK_mcpConnectorAccount_workspace" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."mcpConnectorAccount" DROP CONSTRAINT "FK_mcpConnectorAccount_workspace"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_mcpConnectorAccount_workspace_user"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."UQ_mcpConnectorAccount_workspace_user_app"',
    );
    await queryRunner.query('DROP TABLE "core"."mcpConnectorAccount"');
  }
}
