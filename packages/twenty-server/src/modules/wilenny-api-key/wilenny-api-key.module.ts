import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { WilennyApiKeyController } from 'src/modules/wilenny-api-key/controllers/wilenny-api-key.controller';
import { WilennyApiKeyEntity } from 'src/modules/wilenny-api-key/entities/wilenny-api-key.entity';
import { WilennyApiKeyService } from 'src/modules/wilenny-api-key/services/wilenny-api-key.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([WilennyApiKeyEntity, UserEntity]),
    TokenModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [WilennyApiKeyController],
  providers: [WilennyApiKeyService, JwtAuthGuard],
  exports: [WilennyApiKeyService],
})
export class WilennyApiKeyModule {}
