export type McpConnectorTokenResponse = {
  accessToken: string;
  refreshToken: string | null;
  expiresInSeconds: number | null;
  scopes: string[];
  providerAccountId: string | null;
};

// Registry entry for one connectable app. Notion speaks MCP over HTTPS and
// its OAuth endpoints come from its authorization server metadata; Google
// Drive has no MCP endpoint, so it is used through its REST API with the
// same per-user OAuth grant.
export type McpConnectorProvider = {
  appId: string;
  kind: 'remote-mcp' | 'rest-api';
  // Only for kind "remote-mcp".
  mcpUrl?: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  clientIdEnvVar: string;
  clientSecretEnvVar: string;
  scopes: string[];
  extraAuthorizeParams?: Record<string, string>;
};
