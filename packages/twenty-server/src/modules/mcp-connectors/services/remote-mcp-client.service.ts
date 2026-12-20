import { Injectable, Logger } from '@nestjs/common';

import {
  type CallToolResult,
  Client,
  StreamableHTTPClientTransport,
  type Tool,
} from '@modelcontextprotocol/client';
import { isDefined } from 'twenty-shared/utils';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { type AxiosInstance } from 'axios';

const MCP_CLIENT_INFO = { name: 'wilenny', version: '1.0.0' };
const LIST_TOOLS_TIMEOUT_MS = 20_000;
const CALL_TOOL_TIMEOUT_MS = 60_000;
const MAX_TOOL_PAGES = 10;

type ConnectorMcpTarget = {
  workspaceId: string;
  userId: string;
  appId: string;
  url: string;
  accessToken: string;
};

// Outbound MCP client for a connected remote server (Notion). It reuses the
// secure HTTP client of the codebase and always authenticates with the
// caller's own decrypted token, resolved per (workspace, user, app).
@Injectable()
export class RemoteMcpClientService {
  private readonly logger = new Logger(RemoteMcpClientService.name);

  constructor(
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly connectorAccountService: McpConnectorAccountService,
  ) {}

  async listTools({
    workspaceId,
    userId,
    appId,
    url,
    accessToken,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    url: string;
    accessToken: string;
  }): Promise<Tool[]> {
    return this.withConnectedClient({
      workspaceId,
      userId,
      appId,
      url,
      accessToken,
      timeoutMs: LIST_TOOLS_TIMEOUT_MS,
      run: ({ client, signal }) => this.listToolPages({ client, signal }),
    });
  }

  async callTool({
    workspaceId,
    userId,
    appId,
    url,
    accessToken,
    toolName,
    toolArguments,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    url: string;
    accessToken: string;
    toolName: string;
    toolArguments: Record<string, unknown>;
  }): Promise<CallToolResult> {
    return this.withConnectedClient({
      workspaceId,
      userId,
      appId,
      url,
      accessToken,
      timeoutMs: CALL_TOOL_TIMEOUT_MS,
      run: ({ client, signal }) =>
        client.request(
          {
            method: 'tools/call',
            params: { name: toolName, arguments: toolArguments },
          },
          { signal },
        ),
    });
  }

  private async withConnectedClient<TResult>({
    workspaceId,
    userId,
    appId,
    url,
    accessToken,
    timeoutMs,
    run,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    url: string;
    accessToken: string;
    timeoutMs: number;
    run: (connection: { client: Client; signal: AbortSignal }) => Promise<TResult>;
  }): Promise<TResult> {
    const target: ConnectorMcpTarget = {
      workspaceId,
      userId,
      appId,
      url,
      accessToken,
    };

    const signal = AbortSignal.timeout(timeoutMs);
    const client = new Client(MCP_CLIENT_INFO);
    const transport = new StreamableHTTPClientTransport(new URL(target.url), {
      fetch: this.buildFetch({ workspaceId: target.workspaceId, timeoutMs }),
      requestInit: { headers: { Authorization: `Bearer ${target.accessToken}` } },
    });

    try {
      await client.connect(transport, { signal });

      return await run({ client, signal });
    } finally {
      await client.close().catch(() => undefined);
    }
  }

  private async listToolPages({
    client,
    signal,
    cursor,
    pageIndex = 0,
  }: {
    client: Client;
    signal: AbortSignal;
    cursor?: string;
    pageIndex?: number;
  }): Promise<Tool[]> {
    if (pageIndex >= MAX_TOOL_PAGES) {
      throw new Error(`MCP server returned more than ${MAX_TOOL_PAGES} pages of tools`);
    }

    const page = await client.request(
      { method: 'tools/list', params: isDefined(cursor) ? { cursor } : {} },
      { signal },
    );

    if (!isDefined(page.nextCursor)) {
      return page.tools;
    }

    const nextPages = await this.listToolPages({
      client,
      signal,
      cursor: page.nextCursor,
      pageIndex: pageIndex + 1,
    });

    return [...page.tools, ...nextPages];
  }

  private buildFetch({
    workspaceId,
    timeoutMs,
  }: {
    workspaceId: string;
    timeoutMs: number;
  }) {
    return this.secureHttpClientService.createFetchLike({
      context: { workspaceId, source: 'mcp-connector' },
      timeoutMs,
    });
  }

  // Convenience for remote MCP connectors that register through CIMD/DCR:
  // resolves (and refreshes if needed) the caller's own token, then lists tools.
  async listToolsForRemoteConnector({
    workspaceId,
    userId,
    appId,
    provider,
    mcpUrl,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    provider: any;
    mcpUrl: string;
  }): Promise<Tool[]> {
    const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
      workspaceId,
      userId,
      source: 'mcp-connector',
    });

    const accessToken =
      await this.connectorAccountService.resolveAccessTokenForUser({
        workspaceId,
        userId,
        appId,
        provider,
        httpClient,
      });

    return this.listTools({ workspaceId, userId, appId, url: mcpUrl, accessToken });
  }

  async callToolForRemoteConnector({
    workspaceId,
    userId,
    appId,
    provider,
    mcpUrl,
    toolName,
    toolArguments,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    provider: any;
    mcpUrl: string;
    toolName: string;
    toolArguments: Record<string, unknown>;
  }): Promise<CallToolResult> {
    const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
      workspaceId,
      userId,
      source: 'mcp-connector',
    });

    const accessToken =
      await this.connectorAccountService.resolveAccessTokenForUser({
        workspaceId,
        userId,
        appId,
        provider,
        httpClient,
      });

    return this.callTool({
      workspaceId,
      userId,
      appId,
      url: mcpUrl,
      accessToken,
      toolName,
      toolArguments,
    });
  }

  // Convenience used by callers that hold no token yet: resolves (and
  // refreshes if needed) the caller's own token through the account service.
  async listToolsForConnector({
    workspaceId,
    userId,
    appId,
    url,
    provider,
    httpClient,
  }: {
    workspaceId: string;
    userId: string;
    appId: string;
    url: string;
    provider: Parameters<McpConnectorAccountService['resolveAccessTokenForUser']>[0]['provider'];
    httpClient: AxiosInstance;
  }): Promise<Tool[]> {
    const accessToken =
      await this.connectorAccountService.resolveAccessTokenForUser({
        workspaceId,
        userId,
        appId,
        provider,
        httpClient,
      });

    return this.listTools({ workspaceId, userId, appId, url, accessToken });
  }
}
