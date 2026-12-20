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
  it('registers Supabase and Linear as remote MCP providers', () => {
    expect(MCP_CONNECTOR_PROVIDERS.supabase).toMatchObject({
      kind: 'remote-mcp',
      mcpUrl: 'https://mcp.supabase.com/mcp',
    });
    expect(MCP_CONNECTOR_PROVIDERS.linear).toMatchObject({
      kind: 'remote-mcp',
      mcpUrl: 'https://mcp.linear.app/mcp',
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

  it('registers Vercel as a CIMD remote MCP provider', () => {
    const provider = MCP_CONNECTOR_PROVIDERS.vercel;

    expect(provider).toMatchObject({
      kind: 'remote-mcp',
      mcpUrl: 'https://mcp.vercel.com/',
      registration: 'cimd',
    });
    expect(
      buildOAuthService({}).isProviderConfigured(provider),
    ).toBe(true);
  });

  it('builds the Canva authorize URL with its scopes', async () => {
    const provider = MCP_CONNECTOR_PROVIDERS.canva;
    const service = buildOAuthService({
      CANVA_MCP_CLIENT_ID: 'canva-client-id',
      CANVA_MCP_CLIENT_SECRET: 'canva-secret',
    });
    const url = new URL(
      await service.buildAuthorizeUrl({
        provider,
        redirectUri: 'https://example.com/api/mcp/oauth/callback',
        userId: 'user-1',
        workspaceId: 'workspace-1',
      }),
    );

    expect(url.searchParams.get('client_id')).toBe('canva-client-id');
    expect(url.searchParams.get('scope')).toBe('design:meta:read design:content:read');
  });
});
