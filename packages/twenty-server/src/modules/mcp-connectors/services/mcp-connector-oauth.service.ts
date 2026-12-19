import { Injectable } from '@nestjs/common';

import { createHash, randomBytes } from 'crypto';

import type { AxiosInstance } from 'axios';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  McpConnectorException,
  McpConnectorExceptionCode,
} from 'src/modules/mcp-connectors/mcp-connector.exception';
import { type McpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';
import { type McpConnectorTokenResponse } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';

type TokenEndpointResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  // Google returns granted scopes in a separate field on refresh.
  scope_granted?: string;
};

const TOKEN_REQUEST_TIMEOUT_MS = 20_000;

const TOKEN_EXCHANGE_HTTP_CONTEXT = {
  source: 'mcp-connector' as const,
};

// OAuth2 authorization-code flow for the connector providers. Credentials
// come only from environment variables; a provider without them reports
// "not configured" instead of failing obscurely.
@Injectable()
export class McpConnectorOAuthService {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly oauthStateService: McpConnectorOAuthStateService,
  ) {}

  isProviderConfigured(provider: McpConnectorProvider): boolean {
    return (
      isNonEmptyString(this.resolveClientId(provider)) &&
      isNonEmptyString(this.getEnvValue(provider.clientSecretEnvVar))
    );
  }

  buildAuthorizeUrl({
    provider,
    redirectUri,
    userId,
    workspaceId,
    returnTo,
  }: {
    provider: McpConnectorProvider;
    redirectUri: string;
    userId: string;
    workspaceId: string;
    returnTo?: string;
  }): string {
    const clientId = this.resolveClientId(provider);

    if (!isNonEmptyString(clientId) || !isNonEmptyString(this.getEnvValue(provider.clientSecretEnvVar))) {
      throw new McpConnectorException(
        `Connector "${provider.appId}" is not configured: set ${this.describeClientIdEnvVars(provider)} and ${provider.clientSecretEnvVar}.`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    // PKCE (S256) — used only when the provider supports it. Slack's
    // classic OAuth v2 flow rejects code_challenge.
    const usePkce = provider.usePkce !== false;
    const codeVerifier = usePkce ? this.generateCodeVerifier() : undefined;
    const codeChallenge = codeVerifier
      ? this.codeChallengeFor(codeVerifier)
      : undefined;

    const state = this.oauthStateService.create({
      userId,
      workspaceId,
      appId: provider.appId,
      codeVerifier,
      returnTo,
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      ...provider.extraAuthorizeParams,
    });

    if (usePkce && codeChallenge) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }

    if (provider.sendScopeParam !== false && provider.scopes.length > 0) {
      params.set('scope', provider.scopes.join(provider.scopeSeparator ?? ' '));
    }

    return `${provider.authorizationEndpoint}?${params.toString()}`;
  }

  async exchangeCodeForTokens({
    provider,
    code,
    redirectUri,
    httpClient,
    workspaceId,
    codeVerifier,
  }: {
    provider: McpConnectorProvider;
    code: string;
    redirectUri: string;
    httpClient: AxiosInstance;
    workspaceId: string;
    codeVerifier?: string;
  }): Promise<McpConnectorTokenResponse> {
    void workspaceId;

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    });
    if (codeVerifier) {
      body.set('code_verifier', codeVerifier);
    }

    const response = await this.postToTokenEndpoint({
      provider,
      httpClient,
      body,
    });

    return this.toTokenResponse(response, provider);
  }

  // Resolves the client id from the primary variable or its declared
  // fallbacks (e.g. VERCEL_MCP_CLIENT_ID or VERCEL_CLIENT_ID).
  resolveClientId(provider: McpConnectorProvider): string | undefined {
    const names = [
      provider.clientIdEnvVar,
      ...(provider.clientIdFallbackEnvVars ?? []),
    ];

    for (const name of names) {
      const value = this.getEnvValue(name);

      if (isNonEmptyString(value)) {
        return value;
      }
    }

    return undefined;
  }

  private describeClientIdEnvVars(provider: McpConnectorProvider): string {
    const names = [
      provider.clientIdEnvVar,
      ...(provider.clientIdFallbackEnvVars ?? []),
    ];

    return names.join(' (or ') + ')'.repeat(names.length - 1);
  }

  async refreshAccessToken({
    provider,
    refreshToken,
    httpClient,
    workspaceId,
  }: {
    provider: McpConnectorProvider;
    refreshToken: string;
    httpClient: AxiosInstance;
    workspaceId: string;
  }): Promise<McpConnectorTokenResponse> {
    void workspaceId;

    const response = await this.postToTokenEndpoint({
      provider,
      httpClient,
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });

    const tokens = this.toTokenResponse(response, provider);

    // Providers may omit the refresh token on refresh; keep the old one.
    return {
      ...tokens,
      refreshToken: tokens.refreshToken ?? refreshToken,
    };
  }

  private async postToTokenEndpoint({
    provider,
    httpClient,
    body,
  }: {
    provider: McpConnectorProvider;
    httpClient: AxiosInstance;
    body: URLSearchParams;
  }): Promise<TokenEndpointResponse> {
    const clientId = this.resolveClientId(provider);
    const clientSecret = this.getEnvValue(provider.clientSecretEnvVar);

    if (!isNonEmptyString(clientId) || !isNonEmptyString(clientSecret)) {
      throw new McpConnectorException(
        `Connector "${provider.appId}" is not configured: set ${this.describeClientIdEnvVars(provider)} and ${provider.clientSecretEnvVar}.`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    const useBodyAuth = provider.tokenEndpointAuth === 'body';
    const requestBody = new URLSearchParams(body);

    if (useBodyAuth) {
      requestBody.set('client_id', clientId);
      requestBody.set('client_secret', clientSecret);
    }

    try {
      const { data } = await httpClient.post<TokenEndpointResponse>(
        provider.tokenEndpoint,
        requestBody.toString(),
        {
          timeout: TOKEN_REQUEST_TIMEOUT_MS,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            ...(useBodyAuth
              ? {}
              : {
                  Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
                }),
          },
        },
      );

      return data;
    } catch (error) {
      throw new McpConnectorException(
        `Token exchange for "${provider.appId}" failed: ${error instanceof Error ? error.message : String(error)}`,
        McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
      );
    }
  }

  private toTokenResponse(
    response: TokenEndpointResponse,
    provider: McpConnectorProvider,
  ): McpConnectorTokenResponse {
    if (!isDefined(response.access_token)) {
      throw new McpConnectorException(
        `Token endpoint for "${provider.appId}" returned no access token`,
        McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
      );
    }

    const scopeString = response.scope ?? response.scope_granted ?? '';

    return {
      accessToken: response.access_token,
      refreshToken: response.refresh_token ?? null,
      expiresInSeconds:
        isDefined(response.expires_in) && response.expires_in > 0
          ? response.expires_in
          : null,
      scopes:
        scopeString.length > 0
          ? scopeString.split(/\s+/).filter(Boolean)
          : [...provider.scopes],
      providerAccountId: null,
    };
  }

  private generateCodeVerifier(): string {
    return randomBytes(32).toString('base64url');
  }

  private codeChallengeFor(verifier: string): string {
    return createHash('sha256').update(verifier).digest('base64url');
  }

  private getEnvValue(name: string): string | undefined {
    const value = this.twentyConfigService.get(
      name as Parameters<TwentyConfigService['get']>[0],
    );

    return isNonEmptyString(value) ? value : undefined;
  }
}

export { TOKEN_EXCHANGE_HTTP_CONTEXT };
