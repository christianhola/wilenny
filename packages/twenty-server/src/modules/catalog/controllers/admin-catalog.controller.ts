import { Controller, ForbiddenException, Post, UseFilters, UseGuards } from '@nestjs/common';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { userIsFullAdmin } from 'src/engine/core-modules/impersonation/utils/user-is-full-admin.util';
import { type UserEntity } from 'src/engine/core-modules/user/user.entity';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';

import { CatalogService } from 'src/modules/catalog/services/catalog.service';

@Controller('admin/catalog')
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class AdminCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Post('sync')
  @UseGuards(JwtAuthGuard)
  async sync(@AuthUser() user: UserEntity) {
    if (!userIsFullAdmin(user as any)) {
      throw new ForbiddenException('Admin access required');
    }
    return this.catalogService.syncGithub();
  }
}
