// The OAuth state carries the user it was issued for and expires after 10
// minutes. The signature binds it to this deployment's APP_SECRET, so a
// state minted for another user (or another instance) never validates.
export const MCP_CONNECTOR_OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
export const MCP_CONNECTOR_OAUTH_STATE_VERSION = 1;
export const MCP_CONNECTOR_OAUTH_STATE_SCOPE = 'mcp-connector-oauth-state';
