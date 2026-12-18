import { MCP_CONNECTOR_PROVIDERS } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';

const buildOAuthService = (env: Record<string, string | undefined>) => {
  const configService = {
    get: (key: string) => env[key],
  };
  const stateService = {
    create: () => 'signed-state',
  };

  return new McpConnectorOAuthService(
    configService as never,
    stateService as never,
  );
};

describe('MCP connector providers', () => {
  it('registers Supabase and Linear with their own env vars', () => {
    expect(MCP_CONNECTOR_PROVIDERS.supabase).toMatchObject({
      clientIdEnvVar: 'SUPABASE_MCP_CLIENT_ID',
      clientSecretEnvVar: 'SUPABASE_MCP_CLIENT_SECRET',
    });
    expect(MCP_CONNECTOR_PROVIDERS.linear).toMatchObject({
      clientIdEnvVar: 'LINEAR_MCP_CLIENT_ID',
      clientSecretEnvVar: 'LINEAR_MCP_CLIENT_SECRET',
      scopeSeparator: ',',
      tokenEndpointAuth: 'body',
    });
  });

  it('uses the documented Canva and Cursor OAuth endpoints', () => {
    expect(MCP_CONNECTOR_PROVIDERS.canva.tokenEndpoint).toBe(
      'https://api.canva.com/rest/v1/oauth/token',
    );
    expect(MCP_CONNECTOR_PROVIDERS.cursor.tokenEndpoint).toBe(
      'https://api2.cursor.sh/oauth/applications/token',
    );
    expect(MCP_CONNECTOR_PROVIDERS.cursor.scopes).toEqual(['agent:*']);
  });

  it('accepts VERCEL_CLIENT_ID as fallback for Vercel', () => {
    const provider = MCP_CONNECTOR_PROVIDERS.vercel;
    const service = buildOAuthService({
      VERCEL_CLIENT_ID: 'legacy-client-id',
      VERCEL_MCP_CLIENT_SECRET: 'secret',
    });

    expect(service.isProviderConfigured(provider)).toBe(true);
    expect(service.resolveClientId(provider)).toBe('legacy-client-id');
  });

  it('prefers VERCEL_MCP_CLIENT_ID when both are set', () => {
    const provider = MCP_CONNECTOR_PROVIDERS.vercel;
    const service = buildOAuthService({
      VERCEL_MCP_CLIENT_ID: 'new-client-id',
      VERCEL_CLIENT_ID: 'legacy-client-id',
      VERCEL_MCP_CLIENT_SECRET: 'secret',
    });

    expect(service.resolveClientId(provider)).toBe('new-client-id');
  });

  it('builds the Linear authorize URL with comma-separated scopes', () => {
    const provider = MCP_CONNECTOR_PROVIDERS.linear;
    const service = buildOAuthService({
      LINEAR_MCP_CLIENT_ID: 'linear-client-id',
      LINEAR_MCP_CLIENT_SECRET: 'linear-secret',
    });
    const url = new URL(
      service.buildAuthorizeUrl({
        provider,
        redirectUri: 'https://example.com/api/mcp/oauth/callback',
        userId: 'user-1',
        workspaceId: 'workspace-1',
      }),
    );

    expect(url.searchParams.get('client_id')).toBe('linear-client-id');
    expect(url.searchParams.get('scope')).toBe('read');
  });
});
