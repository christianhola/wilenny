import {
  Controller,
  Get,
  HttpCode,
  Param,
  Query,
  Res,
  UseFilters,
} from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { type Response } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  McpConnectorException,
  McpConnectorExceptionCode,
} from 'src/modules/mcp-connectors/mcp-connector.exception';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';
import {
  buildMcpConnectorFrontRedirect,
  buildMcpConnectorRedirectUri,
  resolveMcpConnectorReturnTo,
} from 'src/modules/mcp-connectors/utils/mcp-connector-redirect.util';

// Public OAuth callback. The provider redirects the browser to the server
// domain, where the frontend session cookie is not sent, so this route does
// not use JwtAuthGuard. The signed, expiring state is the proof of identity:
// it carries the user, workspace and app the flow was started for. The appId
// in the path must match the appId in the state.
@Controller('mcp-connectors')
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class McpOAuthCallbackController {
  private readonly logger = new Logger(McpOAuthCallbackController.name);

  @Get('client-metadata')
  clientMetadata(): Record<string, unknown> {
    const serverUrl = String(
      this.twentyConfigService.get('SERVER_URL' as any) || 'http://localhost:3000',
    ).replace(/\/+$/, '');

    return {
      client_id: `${serverUrl}/mcp-connectors/client-metadata`,
      client_name: 'Wilenny',
      client_uri: serverUrl,
      redirect_uris: [`${serverUrl}/api/mcp/oauth/callback`],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: 'default',
    };
  }

  constructor(
    private readonly accountService: McpConnectorAccountService,
    private readonly oauthService: McpConnectorOAuthService,
    private readonly oauthStateService: McpConnectorOAuthStateService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly secureHttpClientService: SecureHttpClientService,
  ) {}

  @Get(':appId/callback')
  @HttpCode(302)
  async callback(
    @Param('appId') appId: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Query('error_description') oauthErrorDescription: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const provider = getMcpConnectorProvider(appId);

      if (!provider) {
        throw new McpConnectorException(
          `App "${appId}" is not connectable yet`,
          McpConnectorExceptionCode.APP_NOT_CONNECTABLE,
        );
      }

      if (isDefined(oauthError)) {
        throw new McpConnectorException(
          `OAuth provider returned error "${oauthError}"${isDefined(oauthErrorDescription) ? `: ${oauthErrorDescription}` : ''}`,
          McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
        );
      }

      if (!isDefined(code) || !isDefined(state)) {
        throw new McpConnectorException(
          'Missing OAuth code or state',
          McpConnectorExceptionCode.INVALID_OAUTH_STATE,
        );
      }

      const parsedState = this.oauthStateService.verifyForApp({
        state,
        appId,
      });

      const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
        workspaceId: parsedState.workspaceId,
        userId: parsedState.userId,
        source: 'mcp-connector',
      });

      const tokens = await this.oauthService.exchangeCodeForTokens({
        provider,
        code,
        redirectUri: buildMcpConnectorRedirectUri(this.twentyConfigService),
        httpClient,
        workspaceId: parsedState.workspaceId,
        codeVerifier: parsedState.codeVerifier,
      });

      await this.accountService.saveTokensForUser({
        workspaceId: parsedState.workspaceId,
        userId: parsedState.userId,
        appId,
        tokens,
      });

      res.redirect(
        buildMcpConnectorFrontRedirect(this.twentyConfigService, {
          appId,
          connected: true,
          origin: resolveMcpConnectorReturnTo(
            this.twentyConfigService,
            parsedState.returnTo,
          ),
        }),
      );
    } catch (error) {
      // Log the real cause server-side (provider, OAuth error code and message)
      // without ever logging the code, state or tokens.
      this.logger.error(
        `MCP OAuth callback failed for app "${appId}": ${
          error instanceof Error ? error.message : String(error)
        } (oauthError=${oauthError ?? 'none'}, hasDescription=${isDefined(oauthErrorDescription)})`,
      );
      // Never expose raw exception JSON/stack traces to the user: redirect
      // back to the connectors UI with a generic error status instead.
      res.redirect(
        buildMcpConnectorFrontRedirect(this.twentyConfigService, {
          appId,
          connected: false,
        }),
      );
    }
  }
}
