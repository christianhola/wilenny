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
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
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
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';

// Per-user MCP connector routes. Every route requires an authenticated user
// session (or access token) bound to a workspace; the OAuth callback also
// validates the signed state issued at /start. Tokens never leave the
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
    private readonly oauthStateService: McpConnectorOAuthStateService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly secureHttpClientService: SecureHttpClientService,
  ) {}

  @Get(':appId/start')
  start(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser() user: UserEntity,
    @Param('appId') appId: string,
    @Query('returnTo') returnToQuery: string | undefined,
    @Query('write') writeQuery: string | undefined,
    @Req() req: Request,
  ): { authorizationUrl: string; appId: string } {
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
      this.resolveReturnTo(returnToQuery) ??
      this.resolveReturnTo(req.headers.origin ?? req.headers.referer);

    const authorizationUrl = this.oauthService.buildAuthorizeUrl({
      provider: this.withRequestedScopes(provider, writeQuery),
      redirectUri: this.buildRedirectUri(appId),
      userId: user.id,
      workspaceId: workspace.id,
      returnTo,
    });

    return { authorizationUrl, appId };
  }

  @Get(':appId/callback')
  @HttpCode(302)
  async callback(
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser() user: UserEntity,
    @Param('appId') appId: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const provider = getMcpConnectorProvider(appId);

    if (!provider) {
      throw new McpConnectorException(
        `App "${appId}" is not connectable yet`,
        McpConnectorExceptionCode.APP_NOT_CONNECTABLE,
      );
    }

    if (!isDefined(code) || !isDefined(state)) {
      throw new McpConnectorException(
        'Missing OAuth code or state',
        McpConnectorExceptionCode.INVALID_OAUTH_STATE,
      );
    }

    const parsedState = this.oauthStateService.verifyAndParse({
      state,
      userId: user.id,
      workspaceId: workspace.id,
      appId,
    });

    const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
      workspaceId: workspace.id,
      userId: user.id,
      source: 'mcp-connector',
    });

    const tokens = await this.oauthService.exchangeCodeForTokens({
      provider,
      code,
      redirectUri: this.buildRedirectUri(appId),
      httpClient,
      workspaceId: workspace.id,
      codeVerifier: parsedState.codeVerifier,
    });

    await this.accountService.saveTokensForUser({
      workspaceId: workspace.id,
      userId: user.id,
      appId,
      tokens,
    });

    res.redirect(
      this.buildFrontRedirect(appId, true, this.resolveReturnTo(parsedState.returnTo)),
    );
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

    if (!wantsWrite || !isDefined(provider.writeScopes) || provider.writeScopes.length === 0) {
      return provider;
    }

    return {
      ...provider,
      scopes: Array.from(new Set([...provider.scopes, ...provider.writeScopes])),
    };
  }

  private buildRedirectUri(appId: string): string {
    const serverUrl = (
      this.twentyConfigService.get('SERVER_URL') ?? ''
    ).replace(/\/+$/, '');

    return `${serverUrl}/mcp-connectors/${appId}/callback`;
  }

  private buildFrontRedirect(
    appId: string,
    connected: boolean,
    origin?: string,
  ): string {
    const base = (
      origin ??
      this.twentyConfigService.get('FRONTEND_URL') ??
      ''
    ).replace(/\/+$/, '');
    const params = new URLSearchParams({
      tab: 'mcp',
      mcpConnector: appId,
      status: connected ? 'connected' : 'error',
    });

    return `${base}/settings/ai?${params.toString()}`;
  }

  // Only allow the production frontend origin and Vercel preview origins so
  // the OAuth callback cannot be turned into an open redirect.
  private resolveReturnTo(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) {
      value = value[0];
    }

    if (typeof value !== 'string' || value.trim() === '') {
      return undefined;
    }

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return undefined;
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return undefined;
    }

    const productionOrigin = this.normalizeOrigin(
      this.twentyConfigService.get('FRONTEND_URL'),
    );

    if (productionOrigin && url.origin === productionOrigin) {
      return url.origin;
    }

    // Vercel preview deployments: *.vercel.app (and localhost for dev).
    const hostname = url.hostname.toLowerCase();
    if (hostname.endsWith('.vercel.app') || hostname === 'localhost') {
      return url.origin;
    }

    return undefined;
  }

  private normalizeOrigin(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.trim() === '') {
      return undefined;
    }

    try {
      return new URL(value).origin;
    } catch {
      return undefined;
    }
  }
}
