import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.79.0', 1797700000000)
export class CreateCatalogItemToolTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "core"."catalogItemTool" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "catalogItemId" uuid NOT NULL,
        "toolName" text NOT NULL,
        UNIQUE ("catalogItemId", "toolName")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "core"."catalogItemTool"');
  }
}
