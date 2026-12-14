import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { SyncPageCoverLockedFieldsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1796920901000-sync-page-cover-locked-fields.command';
import { TwentyStandardApplicationModule } from 'src/engine/workspace-manager/twenty-standard-application/twenty-standard-application.module';

@Module({
  imports: [TwentyStandardApplicationModule, WorkspaceIteratorModule],
  providers: [SyncPageCoverLockedFieldsCommand],
})
export class V2_75_UpgradeVersionCommandModule {}
