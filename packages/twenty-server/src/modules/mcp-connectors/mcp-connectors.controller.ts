import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Query,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';

import { type Request, type Response } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { WorkspaceNotSuspendedGuard } from 'src/engine/guards/workspace-not-suspended.guard';
import {
  McpConnectorException,
  McpConnectorExceptionCode,
} from 'src/modules/mcp-connectors/mcp-connector.exception';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { type McpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import {
  buildMcpConnectorRedirectUri,
  resolveMcpConnectorReturnTo,
} from 'src/modules/mcp-connectors/utils/mcp-connector-redirect.util';

// Per-user MCP connector routes. Every route requires an authenticated user
// session (or access token) bound to a workspace. The OAuth callback lives in
// McpOAuthCallbackController because the provider redirect lands on the
// server domain without the frontend session cookie. Tokens never leave the
// server: list returns metadata only.
@Controller('mcp-connectors')
@UseGuards(
  JwtAuthGuard,
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: false,
      application: { withUser: false, withoutUser: false },
    },
    requiredPermissionFlags: [],
  }),
  WorkspaceNotSuspendedGuard,
)
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class McpConnectorsController {
  constructor(
    private readonly accountService: McpConnectorAccountService,
    private readonly oauthService: McpConnectorOAuthService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  @Get(':appId/start')
  async start(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser() user: UserEntity,
    @Param('appId') appId: string,
    @Query('returnTo') returnToQuery: string | undefined,
    @Query('write') writeQuery: string | undefined,
    @Req() req: Request,
  ): Promise<{ authorizationUrl: string; appId: string }> {
    const provider = getMcpConnectorProvider(appId);

    if (!provider) {
      throw new McpConnectorException(
        `App "${appId}" is not connectable yet`,
        McpConnectorExceptionCode.APP_NOT_CONNECTABLE,
      );
    }

    // Capture where the flow started so the callback can return there
    // (production or a Vercel preview URL). Falls back to FRONTEND_URL.
    const returnTo =
      resolveMcpConnectorReturnTo(this.twentyConfigService, returnToQuery) ??
      resolveMcpConnectorReturnTo(
        this.twentyConfigService,
        req.headers.origin ?? req.headers.referer,
      );

    const authorizationUrl = await this.oauthService.buildAuthorizeUrl({
      provider: this.withRequestedScopes(provider, writeQuery),
      redirectUri: buildMcpConnectorRedirectUri(this.twentyConfigService),
      userId: user.id,
      workspaceId: workspace.id,
      returnTo,
    });

    return { authorizationUrl, appId };
  }

  @Get()
  async list(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser() user: UserEntity,
  ): Promise<{ connectors: Awaited<ReturnType<McpConnectorAccountService['listForUser']>> }> {
    const connectors = await this.accountService.listForUser({
      workspaceId: workspace.id,
      userId: user.id,
    });

    return { connectors };
  }

  @Delete(':appId')
  @HttpCode(204)
  async remove(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser() user: UserEntity,
    @Param('appId') appId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const deleted = await this.accountService.deleteForUser({
      workspaceId: workspace.id,
      userId: user.id,
      appId,
    });

    if (!deleted) {
      throw new McpConnectorException(
        `No ${appId} connection for this user`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONNECTED,
      );
    }

    res.status(204).send();
  }

  private withRequestedScopes(
    provider: McpConnectorProvider,
    writeQuery: string | undefined,
  ): McpConnectorProvider {
    const wantsWrite = writeQuery === 'true' || writeQuery === '1';

    if (
      provider.sendScopeParam === false ||
      !wantsWrite ||
      !isDefined(provider.writeScopes) ||
      provider.writeScopes.length === 0
    ) {
      return provider;
    }

    return {
      ...provider,
      scopes: Array.from(new Set([...provider.scopes, ...provider.writeScopes])),
    };
  }
}
