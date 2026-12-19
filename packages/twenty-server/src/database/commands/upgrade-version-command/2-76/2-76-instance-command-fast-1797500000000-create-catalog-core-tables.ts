import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1797500000000)
export class CreateCatalogCoreTablesFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS "core"."trustedSource" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying NOT NULL, "providerName" character varying NOT NULL, "githubOwner" character varying NOT NULL, "officialDomain" character varying, "logoUrl" character varying, "defaultVerified" boolean NOT NULL DEFAULT false, "enabled" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_TRUSTED_SOURCE" PRIMARY KEY ("id"))',
    );
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_trustedSource_slug" ON "core"."trustedSource" ("slug")');

    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS "core"."catalogCategory" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying NOT NULL, "name" character varying NOT NULL, "iconName" character varying, "sortOrder" integer NOT NULL DEFAULT 0, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_CATALOG_CATEGORY" PRIMARY KEY ("id"))',
    );
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_catalogCategory_slug" ON "core"."catalogCategory" ("slug")');

    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS "core"."catalogItem" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying NOT NULL, "name" character varying NOT NULL, "description" text, "type" character varying NOT NULL DEFAULT \'skill\', "category" character varying, "publisherName" character varying NOT NULL DEFAULT \'Comunidad\', "publisherDomain" character varying, "iconUrl" character varying, "sourceRepo" character varying, "sourcePath" character varying, "sourceRef" character varying, "commitSha" character varying, "manifestJson" jsonb, "verified" boolean NOT NULL DEFAULT false, "verificationMethod" character varying NOT NULL DEFAULT \'none\', "verifiedAt" TIMESTAMP WITH TIME ZONE, "status" character varying NOT NULL DEFAULT \'active\', "trendingScore" double precision NOT NULL DEFAULT 0, "installCount" integer NOT NULL DEFAULT 0, "authType" character varying NOT NULL DEFAULT \'none\', "installCommand" character varying, "rawMarkdown" text, "starsCount" integer NOT NULL DEFAULT 0, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_CATALOG_ITEM" PRIMARY KEY ("id"))',
    );
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_catalogItem_slug" ON "core"."catalogItem" ("slug")');

    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS "core"."userInstalledItem" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "workspaceId" uuid NOT NULL, "userId" uuid NOT NULL, "catalogItemId" uuid NOT NULL, "installed" boolean NOT NULL DEFAULT true, "enabled" boolean NOT NULL DEFAULT true, "authType" character varying NOT NULL DEFAULT \'none\', "connectionStatus" character varying NOT NULL DEFAULT \'not_required\', "lastError" text, "installedCommitSha" character varying, "installedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_USER_INSTALLED_ITEM" PRIMARY KEY ("id"))',
    );
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_userInstalledItem_workspace_user_item" ON "core"."userInstalledItem" ("workspaceId", "userId", "catalogItemId")');

    await queryRunner.query(
      'CREATE TABLE IF NOT EXISTS "core"."userSkillPreference" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "workspaceId" uuid NOT NULL, "userId" uuid NOT NULL, "connectorSuggestions" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_USER_SKILL_PREFERENCE" PRIMARY KEY ("id"))',
    );
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_userSkillPreference_workspace_user" ON "core"."userSkillPreference" ("workspaceId", "userId")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "core"."userSkillPreference"');
    await queryRunner.query('DROP TABLE IF EXISTS "core"."userInstalledItem"');
    await queryRunner.query('DROP TABLE IF EXISTS "core"."catalogItem"');
    await queryRunner.query('DROP TABLE IF EXISTS "core"."catalogCategory"');
    await queryRunner.query('DROP TABLE IF EXISTS "core"."trustedSource"');
  }
}
