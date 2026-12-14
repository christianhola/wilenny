import { type McpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';

// Apps with a real per-user connection today. appId matches the front
// catalog (McpCatalog.ts): "notion" and "gdrive".
// Notion: official MCP server. Endpoints verified against
// https://mcp.notion.com/.well-known/oauth-authorization-server
// (authorize https://mcp.notion.com/authorize, token https://mcp.notion.com/token,
// scopes_supported ["default"]).
// Google Drive: REST API, wrapped as connector tools on the server side.
export const MCP_CONNECTOR_PROVIDERS: Record<string, McpConnectorProvider> = {
  notion: {
    appId: 'notion',
    kind: 'remote-mcp',
    mcpUrl: 'https://mcp.notion.com/mcp',
    authorizationEndpoint: 'https://mcp.notion.com/authorize',
    tokenEndpoint: 'https://mcp.notion.com/token',
    clientIdEnvVar: 'NOTION_MCP_CLIENT_ID',
    clientSecretEnvVar: 'NOTION_MCP_CLIENT_SECRET',
    scopes: ['default'],
  },
  gdrive: {
    appId: 'gdrive',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
};

export const getMcpConnectorProvider = (
  appId: string,
): McpConnectorProvider | undefined => MCP_CONNECTOR_PROVIDERS[appId];
