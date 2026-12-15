import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { PermissionFlagType } from 'twenty-shared/constants';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import {
  WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY,
} from 'src/modules/wilenny-api-key/constants/wilenny-api-key-access-policies.constant';
import { CreateWilennyApiKeyDto } from 'src/modules/wilenny-api-key/dtos/create-wilenny-api-key.dto';
import { UpdateWilennyApiKeyDto } from 'src/modules/wilenny-api-key/dtos/update-wilenny-api-key.dto';
import { ValidateWilennyApiKeyDto } from 'src/modules/wilenny-api-key/dtos/validate-wilenny-api-key.dto';
import { WilennyApiKeyService } from 'src/modules/wilenny-api-key/services/wilenny-api-key.service';
import { PermissionsRestApiExceptionFilter } from 'src/engine/permissions/utils/permissions-rest-api-exception.filter';

// Wilenny API keys (pieza 11b). Management routes require a user session
// with the API_KEYS_AND_WEBHOOKS permission flag (administrators in the
// default roles). The plaintext key is returned only by POST /.
// Validation is called by a program presenting the key itself; it needs
// no session and needs no other authentication, and it grants nothing
// by itself. It only answers whether the key is valid.
@Controller('wilenny-api-keys')
@UseFilters(
  RestApiExceptionFilter,
  PermissionsRestApiExceptionFilter,
  AuthRestApiExceptionFilter,
)
export class WilennyApiKeyController {
  constructor(private readonly wilennyApiKeyService: WilennyApiKeyService) {}

  @Post('validate')
  @HttpCode(200)
  @UsePipes(new ValidationPipe())
  async validate(@Body() dto: ValidateWilennyApiKeyDto) {
    return this.wilennyApiKeyService.validateKey(dto.key);
  }

  @Get()
  @UseGuards(JwtAuthGuard, AccessPolicyGuard(WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY))
  async list(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
  ) {
    return this.wilennyApiKeyService.listKeys({
      workspaceId: workspace.id,
      userId: user.id,
    });
  }

  @Post()
  @HttpCode(201)
  @UseGuards(JwtAuthGuard, AccessPolicyGuard(WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY))
  @UsePipes(new ValidationPipe())
  async create(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Body() dto: CreateWilennyApiKeyDto,
  ) {
    return this.wilennyApiKeyService.createKey({
      workspaceId: workspace.id,
      userId: user.id,
      name: dto.name,
    });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, AccessPolicyGuard(WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY))
  async getOne(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
  ) {
    return this.wilennyApiKeyService.getKey({
      workspaceId: workspace.id,
      userId: user.id,
      id,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AccessPolicyGuard(WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY))
  @UsePipes(new ValidationPipe())
  async update(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
    @Body() dto: UpdateWilennyApiKeyDto,
  ) {
    return this.wilennyApiKeyService.updateKey({
      workspaceId: workspace.id,
      userId: user.id,
      id,
      name: dto.name,
      permissionLevel: dto.permissionLevel,
    });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AccessPolicyGuard(WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY))
  async revoke(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: UserEntity,
    @Param('id') id: string,
  ) {
    return this.wilennyApiKeyService.revokeKey({
      workspaceId: workspace.id,
      userId: user.id,
      id,
    });
  }
}

// Re-exported so callers can reference the required flag without
// importing twenty-shared directly.
export const WILENNY_API_KEY_REQUIRED_PERMISSION_FLAG =
  PermissionFlagType.API_KEYS_AND_WEBHOOKS;
