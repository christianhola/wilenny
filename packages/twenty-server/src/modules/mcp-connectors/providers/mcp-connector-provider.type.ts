export type McpConnectorTokenResponse = {
  accessToken: string;
  refreshToken: string | null;
  expiresInSeconds: number | null;
  scopes: string[];
  providerAccountId: string | null;
};

// Registry entry for one connectable app. Notion speaks MCP over HTTPS and
// its OAuth endpoints come from its authorization server metadata; Google
// services have no MCP endpoint, so they are used through their REST API
// with the same per-user OAuth grant. writeScopes are only requested when
// the authorization starts with write=true.
export type McpConnectorProvider = {
  appId: string;
  kind: 'remote-mcp' | 'rest-api';
  // Only for kind "remote-mcp".
  mcpUrl?: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  clientIdEnvVar: string;
  // Extra env vars accepted when the primary client id variable is unset.
  clientIdFallbackEnvVars?: string[];
  clientSecretEnvVar: string;
  scopes: string[];
  writeScopes?: string[];
  // Some providers (Linear) expect comma-separated scopes instead of spaces.
  scopeSeparator?: string;
  // Default is HTTP Basic on the token endpoint; "body" sends client_id and
  // client_secret in the form body instead (Linear documents this style).
  tokenEndpointAuth?: 'basic' | 'body';
  extraAuthorizeParams?: Record<string, string>;
};
