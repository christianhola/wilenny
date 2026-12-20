import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

import { CatalogService } from 'src/modules/catalog/services/catalog.service';
import { ImportGithubDto } from 'src/modules/catalog/dtos/import-github.dto';

@Controller('catalog')
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('items')
  async items(
    @Query('q') q?: string,
    @Query('type') type?: string,
    @Query('category') category?: string,
    @Query('provider') provider?: string,
    @Query('runtime') runtime?: string,
    @Query('verifiedOnly') verifiedOnly?: string,
    @Query('trending') trending?: string,
    @Query('sort') sort?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.catalogService.listItems({
      q,
      type,
      category,
      provider,
      runtime,
      verifiedOnly: verifiedOnly === 'true',
      trending: trending === 'true',
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 24,
    });
  }

  @Get('providers')
  async providers() {
    return this.catalogService.listProviders();
  }

  @Get('categories')
  async categories() {
    return this.catalogService.listCategories();
  }

  @Get('items/:slug')
  async item(@Param('slug') slug: string) {
    return this.catalogService.getItem(slug);
  }

  @Post('import-github')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async importGithub(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Body() dto: ImportGithubDto,
  ) {
    return this.catalogService.importGithub(dto.url, dto.category);
  }
}
