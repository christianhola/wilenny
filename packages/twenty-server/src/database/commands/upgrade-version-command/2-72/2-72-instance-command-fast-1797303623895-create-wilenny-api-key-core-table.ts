import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

// Wilenny API keys (pieza 11b). Only the SHA-256 hash of a key is
// stored; the plaintext is shown once at creation and never persisted.
@RegisteredInstanceCommand('2.72.0', 1797303623895)
export class CreateWilennyApiKeyCoreTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE "core"."wilennyApiKey" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "workspaceId" uuid NOT NULL, "userId" uuid NOT NULL, "name" character varying NOT NULL, "keyPrefix" character varying NOT NULL, "keyHash" character varying NOT NULL, "permissionLevel" integer NOT NULL DEFAULT 1, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_WILENNY_API_KEY" PRIMARY KEY ("id"))',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_wilennyApiKey_workspace_user" ON "core"."wilennyApiKey" ("workspaceId", "userId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_wilennyApiKey_workspace_keyPrefix" ON "core"."wilennyApiKey" ("workspaceId", "keyPrefix") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."wilennyApiKey" ADD CONSTRAINT "FK_WILENNY_API_KEY_WORKSPACE" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."wilennyApiKey" ADD CONSTRAINT "FK_WILENNY_API_KEY_USER" FOREIGN KEY ("userId") REFERENCES "core"."user"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."wilennyApiKey" DROP CONSTRAINT "FK_WILENNY_API_KEY_USER"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."wilennyApiKey" DROP CONSTRAINT "FK_WILENNY_API_KEY_WORKSPACE"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_wilennyApiKey_workspace_keyPrefix"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_wilennyApiKey_workspace_user"',
    );
    await queryRunner.query('DROP TABLE "core"."wilennyApiKey"');
  }
}
