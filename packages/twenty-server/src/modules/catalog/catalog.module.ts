import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { TrustedSourceEntity } from 'src/modules/catalog/entities/trusted-source.entity';
import { CatalogCategoryEntity } from 'src/modules/catalog/entities/catalog-category.entity';
import { CatalogItemEntity } from 'src/modules/catalog/entities/catalog-item.entity';
import { UserInstalledItemEntity } from 'src/modules/catalog/entities/user-installed-item.entity';
import { UserSkillPreferenceEntity } from 'src/modules/catalog/entities/user-skill-preference.entity';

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
    ]),
  ],
  controllers: [CatalogController, AdminCatalogController, UserItemsController],
  providers: [CatalogService, JwtAuthGuard],
  exports: [CatalogService],
})
export class CatalogModule {}
