import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { SyncPageBlockObjectsCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1796920900000-sync-page-block-objects.command';
import { TwentyStandardApplicationModule } from 'src/engine/workspace-manager/twenty-standard-application/twenty-standard-application.module';

@Module({
  imports: [TwentyStandardApplicationModule, WorkspaceIteratorModule],
  providers: [SyncPageBlockObjectsCommand],
})
export class V2_74_UpgradeVersionCommandModule {}
