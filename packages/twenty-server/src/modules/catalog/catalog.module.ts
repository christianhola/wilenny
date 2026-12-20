import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { ConnectedAccountTokenEncryptionModule } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.module';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { McpConnectorsModule } from 'src/modules/mcp-connectors/mcp-connectors.module';
import { TrustedSourceEntity } from 'src/modules/catalog/entities/trusted-source.entity';
import { CatalogCategoryEntity } from 'src/modules/catalog/entities/catalog-category.entity';
import { CatalogItemEntity } from 'src/modules/catalog/entities/catalog-item.entity';
import { UserInstalledItemEntity } from 'src/modules/catalog/entities/user-installed-item.entity';
import { UserSkillPreferenceEntity } from 'src/modules/catalog/entities/user-skill-preference.entity';
import { CatalogItemToolEntity } from 'src/modules/catalog/entities/catalog-item-tool.entity';

import { CatalogController } from 'src/modules/catalog/controllers/catalog.controller';
import { AdminCatalogController } from 'src/modules/catalog/controllers/admin-catalog.controller';
import { UserItemsController } from 'src/modules/catalog/controllers/user-items.controller';
import { CatalogService } from 'src/modules/catalog/services/catalog.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TrustedSourceEntity,
      CatalogCategoryEntity,
      CatalogItemEntity,
      UserInstalledItemEntity,
      UserSkillPreferenceEntity,
      CatalogItemToolEntity,
    ]),
    ConnectedAccountTokenEncryptionModule,
    McpConnectorsModule,
    TokenModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [CatalogController, AdminCatalogController, UserItemsController],
  providers: [CatalogService, JwtAuthGuard],
  exports: [CatalogService],
})
export class CatalogModule {}
