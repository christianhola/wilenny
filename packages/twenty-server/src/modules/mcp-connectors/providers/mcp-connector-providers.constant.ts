import { type McpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';

const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_CLIENT_ID_ENV_VAR = 'GOOGLE_DRIVE_CLIENT_ID';
const GOOGLE_CLIENT_SECRET_ENV_VAR = 'GOOGLE_DRIVE_CLIENT_SECRET';
const GOOGLE_EXTRA_AUTHORIZE_PARAMS: Record<string, string> = {
  access_type: 'offline',
  prompt: 'consent',
  include_granted_scopes: 'true',
};

export const MCP_CONNECTOR_PROVIDERS: Record<string, McpConnectorProvider> = {
  notion: {
    appId: 'notion',
    kind: 'remote-mcp',
    mcpUrl: 'https://mcp.notion.com/mcp',
    authorizationEndpoint: 'https://api.notion.com/v1/oauth/authorize',
    tokenEndpoint: 'https://api.notion.com/v1/oauth/token',
    clientIdEnvVar: 'NOTION_MCP_CLIENT_ID',
    clientSecretEnvVar: 'NOTION_MCP_CLIENT_SECRET',
    scopes: ['default'],
  },
  gdrive: {
    appId: 'gdrive',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    writeScopes: ['https://www.googleapis.com/auth/drive'],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
  },
  'google-calendar': {
    appId: 'google-calendar',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    writeScopes: ['https://www.googleapis.com/auth/calendar.events'],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
  },
  'google-docs': {
    appId: 'google-docs',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/documents.readonly'],
    writeScopes: ['https://www.googleapis.com/auth/documents'],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
  },
  'google-sheets': {
    appId: 'google-sheets',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    writeScopes: ['https://www.googleapis.com/auth/spreadsheets'],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
  },
  'google-contacts': {
    appId: 'google-contacts',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/contacts.readonly'],
    writeScopes: ['https://www.googleapis.com/auth/contacts'],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
  },
  gmail: {
    appId: 'gmail',
    kind: 'rest-api',
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
    clientIdEnvVar: GOOGLE_CLIENT_ID_ENV_VAR,
    clientSecretEnvVar: GOOGLE_CLIENT_SECRET_ENV_VAR,
    scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
    writeScopes: [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.compose',
    ],
    extraAuthorizeParams: GOOGLE_EXTRA_AUTHORIZE_PARAMS,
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
