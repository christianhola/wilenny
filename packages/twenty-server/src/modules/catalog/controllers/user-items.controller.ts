import { type Request } from 'express';

import { Body, Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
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
import { PatchUserItemDto } from 'src/modules/catalog/dtos/patch-user-item.dto';

@Controller('user/items')
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
@UseGuards(JwtAuthGuard)
export class UserItemsController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  async list(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
  ) {
    return this.catalogService.listUserItems(workspace.id, user.id);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  async install(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Body() body: { catalogItemId: string },
  ) {
    return this.catalogService.installItem(workspace.id, user.id, body.catalogItemId);
  }

  @Post(':catalogItemId/install')
  async installById(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('catalogItemId') catalogItemId: string,
  ) {
    return this.catalogService.installItem(workspace.id, user.id, catalogItemId);
  }

  @Get('preferences')
  async getPreferences(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
  ) {
    return this.catalogService.getPreferences(workspace.id, user.id);
  }

  @Patch('preferences')
  async patchPreferences(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Body() body: { connectorSuggestions: boolean },
  ) {
    if (typeof body?.connectorSuggestions !== 'boolean') {
      return this.catalogService.getPreferences(workspace.id, user.id);
    }
    return this.catalogService.setPreferences(
      workspace.id,
      user.id,
      body.connectorSuggestions,
    );
  }

  @Patch(':id')
  @UsePipes(new ValidationPipe())
  async patch(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
    @Body() dto: PatchUserItemDto,
  ) {
    return this.catalogService.patchItem(workspace.id, user.id, id, dto);
  }

  @Delete(':id')
  async remove(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
  ) {
    return this.catalogService.uninstallItem(workspace.id, user.id, id);
  }

  @Post(':id/connect')
  async connect(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
    @Body() body: { method: 'oauth' | 'api_key'; apiKey?: string },
    @Req() req: Request,
  ) {
    return this.catalogService.connectItem(
      workspace.id,
      user.id,
      id,
      body.method,
      body.apiKey,
      req.headers.origin,
    );
  }

  @Get(':id/doctor')
  async doctor(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
  ) {
    return this.catalogService.doctorItem(workspace.id, user.id, id);
  }
}
