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
  private readonly remoteDiscoveryCache = new Map<string, any>();

  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly oauthStateService: McpConnectorOAuthStateService,
  ) {}

  isProviderConfigured(provider: McpConnectorProvider): boolean {
    if (provider.kind === 'remote-mcp' && isNonEmptyString(provider.mcpUrl) && provider.registration !== 'none') {
      return true;
    }

    return (
      isNonEmptyString(this.resolveClientId(provider)) &&
      isNonEmptyString(
        provider.clientSecretEnvVar
          ? this.getEnvValue(provider.clientSecretEnvVar)
          : undefined,
      )
    );
  }

  async buildAuthorizeUrl({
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
  }): Promise<string> {
    if (provider.kind === 'remote-mcp' && isNonEmptyString(provider.mcpUrl) && provider.registration !== 'none') {
      return this.buildRemoteAuthorizeUrl({
        provider,
        redirectUri,
        userId,
        workspaceId,
        returnTo,
      });
    }

    const clientId = this.resolveClientId(provider);

    if (!isNonEmptyString(clientId) || !isNonEmptyString(provider.clientSecretEnvVar ? this.getEnvValue(provider.clientSecretEnvVar) : undefined)) {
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
    if (provider.kind === 'remote-mcp' && isNonEmptyString(provider.mcpUrl) && provider.registration !== 'none') {
      return this.exchangeRemoteCode({
        provider,
        code,
        redirectUri,
        codeVerifier,
      });
    }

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
      if (!isNonEmptyString(name)) {
        continue;
      }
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
    if (provider.kind === 'remote-mcp' && isNonEmptyString(provider.mcpUrl) && provider.registration !== 'none') {
      return this.refreshRemoteToken({ provider, refreshToken });
    }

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
    const clientSecret = provider.clientSecretEnvVar ? this.getEnvValue(provider.clientSecretEnvVar) : undefined;

    if (!isNonEmptyString(provider.tokenEndpoint)) {
      throw new McpConnectorException(
        `Connector "${provider.appId}" has no token endpoint`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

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

  private get cimdClientMetadataUrl(): string {
    const serverUrl = String(
      this.twentyConfigService.get('SERVER_URL' as any) || 'http://localhost:3000',
    ).replace(/\/+$/, '');

    return `${serverUrl}/mcp-connectors/client-metadata`;
  }

  private async buildRemoteAuthorizeUrl({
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
  }): Promise<string> {
    const discovery = await this.discoverRemoteProvider(provider, redirectUri);
    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.codeChallengeFor(codeVerifier);
    const state = this.oauthStateService.create({
      userId,
      workspaceId,
      appId: provider.appId,
      codeVerifier,
      returnTo,
    });

    const scopes =
      provider.scopes && provider.scopes.length > 0
        ? provider.scopes
        : discovery.scopes || [];

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: discovery.clientId,
      redirect_uri: redirectUri,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    if (scopes.length > 0) {
      params.set('scope', scopes.join(' '));
    }

    if (discovery.resource) {
      params.set('resource', discovery.resource);
    }

    return `${discovery.authorizationEndpoint}?${params.toString()}`;
  }

  private async exchangeRemoteCode({
    provider,
    code,
    redirectUri,
    codeVerifier,
  }: {
    provider: McpConnectorProvider;
    code: string;
    redirectUri: string;
    codeVerifier?: string;
  }): Promise<McpConnectorTokenResponse> {
    const discovery = await this.discoverRemoteProvider(provider, redirectUri);

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    });

    if (codeVerifier) {
      body.set('code_verifier', codeVerifier);
    }

    body.set('client_id', discovery.clientId);
    if (discovery.clientSecret) {
      body.set('client_secret', discovery.clientSecret);
    }

    const response = await fetch(discovery.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new McpConnectorException(
        `Token exchange for "${provider.appId}" failed: ${response.status} ${response.statusText}`,
        McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
      );
    }

    const data = (await response.json()) as any;

    if (!data.access_token) {
      throw new McpConnectorException(
        `Token endpoint for "${provider.appId}" returned no access token`,
        McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
      );
    }

    const scopeString = data.scope ?? data.scope_granted ?? '';

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresInSeconds:
        typeof data.expires_in === 'number' && data.expires_in > 0
          ? data.expires_in
          : null,
      scopes:
        scopeString.length > 0
          ? scopeString.split(/\s+/).filter(Boolean)
          : [...provider.scopes],
      providerAccountId: null,
    };
  }

  private async refreshRemoteToken({
    provider,
    refreshToken,
  }: {
    provider: McpConnectorProvider;
    refreshToken: string;
  }): Promise<McpConnectorTokenResponse> {
    const serverUrl = String(
      this.twentyConfigService.get('SERVER_URL' as any) || 'http://localhost:3000',
    ).replace(/\/+$/, '');
    const redirectUri = `${serverUrl}/api/mcp/oauth/callback`;

    // Re-discover (or reuse cache) so refresh works across restarts.
    const discovery = await this.discoverRemoteProvider(provider, redirectUri);

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: discovery.clientId,
    });

    if (discovery.clientSecret) {
      body.set('client_secret', discovery.clientSecret);
    }

    const response = await fetch(discovery.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new McpConnectorException(
        `Token refresh for "${provider.appId}" failed: ${response.status} ${response.statusText}`,
        McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED,
      );
    }

    const data = (await response.json()) as any;

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? refreshToken,
      expiresInSeconds:
        typeof data.expires_in === 'number' && data.expires_in > 0
          ? data.expires_in
          : null,
      scopes:
        typeof data.scope === 'string' && data.scope.length > 0
          ? data.scope.split(/\s+/).filter(Boolean)
          : [...provider.scopes],
      providerAccountId: null,
    };
  }

  private async discoverRemoteProvider(
    provider: McpConnectorProvider,
    redirectUri: string,
  ): Promise<any> {
    const cacheKey = `${provider.appId}:${redirectUri}`;
    const cached = this.remoteDiscoveryCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    if (!isNonEmptyString(provider.mcpUrl)) {
      throw new McpConnectorException(
        `Connector "${provider.appId}" has no MCP URL`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    // Protected Resource Metadata
    const prm = await this.fetchProtectedResourceMetadata(provider.mcpUrl);
    const authServer = Array.isArray(prm.authorization_servers)
      ? prm.authorization_servers[0]
      : undefined;

    if (!isNonEmptyString(authServer)) {
      throw new McpConnectorException(
        `Connector "${provider.appId}" publishes no authorization server`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    // Authorization Server Metadata
    const asm = await this.fetchAuthorizationServerMetadata(authServer);

    const cimdSupported = asm.client_id_metadata_document_supported === true;
    let clientId: string;
    let clientSecret: string | undefined;

    // Prefer Dynamic Client Registration over CIMD whenever the authorization
    // server offers it: DCR returns a real client_id that works in every
    // environment (including local dev, where the CIMD metadata URL points at
    // localhost and cannot be fetched by the provider). CIMD is only used as
    // a fallback for servers that support it but expose no registration
    // endpoint.
    if (isNonEmptyString(asm.registration_endpoint)) {
      const registration = await this.registerClientDynamically({
        registrationEndpoint: asm.registration_endpoint,
        redirectUri,
        scopes: Array.from(new Set([...provider.scopes, ...(provider.writeScopes ?? [])])),
      });
      clientId = registration.client_id;
      clientSecret = registration.client_secret;
    } else if (cimdSupported) {
      clientId = this.cimdClientMetadataUrl;
    } else {
      throw new McpConnectorException(
        `Connector "${provider.appId}" does not support CIMD or Dynamic Client Registration`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    const discovery = {
      appId: provider.appId,
      resource: prm.resource || provider.mcpUrl,
      authorizationEndpoint: asm.authorization_endpoint,
      tokenEndpoint: asm.token_endpoint,
      clientId,
      clientSecret,
      scopes: Array.isArray(prm.scopes_supported)
        ? prm.scopes_supported
        : Array.isArray(asm.scopes_supported)
          ? asm.scopes_supported
          : provider.scopes,
      cimdSupported,
      redirectUri,
    };

    this.remoteDiscoveryCache.set(cacheKey, discovery);
    return discovery;
  }

  private async fetchProtectedResourceMetadata(mcpUrl: string): Promise<any> {
    const url = new URL(mcpUrl);
    const pathSuffix = url.pathname && url.pathname !== '/' ? url.pathname : '';
    const candidates = [
      `${url.origin}/.well-known/oauth-protected-resource${pathSuffix}`,
      `${url.origin}/.well-known/oauth-protected-resource`,
    ];

    for (const candidate of candidates) {
      try {
        const response = await fetch(candidate);
        if (response.ok) {
          return await response.json();
        }
      } catch {
        // try next
      }
    }

    throw new McpConnectorException(
      'Protected resource metadata not found',
      McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
    );
  }

  private async fetchAuthorizationServerMetadata(authServer: string): Promise<any> {
    const base = authServer.replace(/\/+$/, '');
    const candidates = [
      `${base}/.well-known/oauth-authorization-server`,
      `${base}/.well-known/openid-configuration`,
    ];

    for (const candidate of candidates) {
      try {
        const response = await fetch(candidate);
        if (response.ok) {
          return await response.json();
        }
      } catch {
        // try next
      }
    }

    throw new McpConnectorException(
      'Authorization server metadata not found',
      McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
    );
  }

  private async registerClientDynamically({
    registrationEndpoint,
    redirectUri,
    scopes,
  }: {
    registrationEndpoint: string;
    redirectUri: string;
    scopes: string[];
  }): Promise<{ client_id: string; client_secret?: string }> {
    const metadata = {
      client_name: 'Wilenny',
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: scopes.join(' '),
      client_uri: this.cimdClientMetadataUrl.replace(/\/mcp-connectors\/client-metadata$/, ''),
    };

    const response = await fetch(registrationEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    });

    if (!response.ok) {
      throw new McpConnectorException(
        `Dynamic client registration failed: ${response.status} ${response.statusText}`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    const data = (await response.json()) as any;

    if (!isNonEmptyString(data.client_id)) {
      throw new McpConnectorException(
        'Dynamic client registration returned no client_id',
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    return {
      client_id: data.client_id,
      client_secret: data.client_secret,
    };
  }

  private getEnvValue(name: string): string | undefined {
    const value = this.twentyConfigService.get(
      name as Parameters<TwentyConfigService['get']>[0],
    );

    return isNonEmptyString(value) ? value : undefined;
  }
}

export { TOKEN_EXCHANGE_HTTP_CONTEXT };
