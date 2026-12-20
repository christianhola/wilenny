export type McpConnectorTokenResponse = {
  accessToken: string;
  refreshToken: string | null;
  expiresInSeconds: number | null;
  scopes: string[];
  providerAccountId: string | null;
};

// Registry entry for one connectable app. Every connectable app is used
// through its REST API with the per-user OAuth grant (Notion included:
// its OAuth token is a public API token for api.notion.com/v1). writeScopes
// are only requested when the authorization starts with write=true.
export type McpConnectorProvider = {
  appId: string;
  kind: 'remote-mcp' | 'rest-api';
  // Only for kind "remote-mcp".
  mcpUrl?: string;
  // How the remote server registers this app. 'none' means it does not
  // support automatic registration.
  registration?: 'cimd' | 'dcr' | 'cimd-or-dcr' | 'none';
  // Manual (env-based) OAuth endpoints. Optional for remote-mcp providers,
  // which discover them from the server's Protected Resource / Authorization
  // Server metadata.
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  // Manual OAuth client credentials. Optional for remote-mcp providers that
  // register automatically (CIMD / DCR).
  clientIdEnvVar?: string;
  // Extra env vars accepted when the primary client id variable is unset.
  clientIdFallbackEnvVars?: string[];
  clientSecretEnvVar?: string;
  scopes: string[];
  writeScopes?: string[];
  // Some providers (Linear) expect comma-separated scopes instead of spaces.
  scopeSeparator?: string;
  // Default is HTTP Basic on the token endpoint; "body" sends client_id and
  // client_secret in the form body instead (Linear documents this style).
  tokenEndpointAuth?: 'basic' | 'body';
  extraAuthorizeParams?: Record<string, string>;
  // Whether to use PKCE (S256) on the authorization request. Defaults to true.
  // Slack's classic OAuth v2 flow does not support code_challenge.
  usePkce?: boolean;
  // Whether to send the `scope` query parameter. Supabase configures scopes
  // when the OAuth app is created and treats the parameter as deprecated.
  sendScopeParam?: boolean;
};
