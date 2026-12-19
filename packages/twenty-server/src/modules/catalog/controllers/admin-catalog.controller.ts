import { Body, Controller, Post, UseFilters, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';

import { CatalogService } from 'src/modules/catalog/services/catalog.service';

@Controller('admin/catalog')
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class AdminCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Post('sync')
  @UseGuards(JwtAuthGuard)
  async sync() {
    return this.catalogService.syncGithub();
  }
}
