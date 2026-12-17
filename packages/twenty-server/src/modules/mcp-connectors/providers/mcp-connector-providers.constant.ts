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
  gmail: {
    appId: 'gmail',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
  gcalendar: {
    appId: 'gcalendar',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
  gdocs: {
    appId: 'gdocs',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/documents.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
  gsheets: {
    appId: 'gsheets',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
  gcontacts: {
    appId: 'gcontacts',
    kind: 'rest-api',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    clientIdEnvVar: 'GOOGLE_DRIVE_CLIENT_ID',
    clientSecretEnvVar: 'GOOGLE_DRIVE_CLIENT_SECRET',
    scopes: ['https://www.googleapis.com/auth/contacts.readonly'],
    extraAuthorizeParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  },
  canva: {
    appId: 'canva',
    kind: 'rest-api',
    authorizationEndpoint: 'https://canva.com/api/oauth/authorize',
    tokenEndpoint: 'https://api.canva.com/auth/v1/oauth/token',
    clientIdEnvVar: 'CANVA_MCP_CLIENT_ID',
    clientSecretEnvVar: 'CANVA_MCP_CLIENT_SECRET',
    scopes: ['design:content:read'],
    extraAuthorizeParams: {},
  },
  vercel: {
    appId: 'vercel',
    kind: 'rest-api',
    authorizationEndpoint: 'https://vercel.com/oauth/authorize',
    tokenEndpoint: 'https://api.vercel.com/login/oauth/token',
    clientIdEnvVar: 'VERCEL_MCP_CLIENT_ID',
    clientSecretEnvVar: 'VERCEL_MCP_CLIENT_SECRET',
    scopes: ['openid', 'email', 'profile', 'offline_access'],
    extraAuthorizeParams: {},
  },
  // Cursor is an MCP *client*, not an OAuth provider: it connects to Wilenny
  // rather than the other way around. Entry kept as a scaffold; fill in a real
  // provider's endpoints if you add a Cursor-side integration.
  cursor: {
    appId: 'cursor',
    kind: 'rest-api',
    authorizationEndpoint: 'https://cursor.com/oauth/authorize',
    tokenEndpoint: 'https://cursor.com/oauth/token',
    clientIdEnvVar: 'CURSOR_MCP_CLIENT_ID',
    clientSecretEnvVar: 'CURSOR_MCP_CLIENT_SECRET',
    scopes: [],
    extraAuthorizeParams: {},
  },
};

export const getMcpConnectorProvider = (
  appId: string,
): McpConnectorProvider | undefined => MCP_CONNECTOR_PROVIDERS[appId];
