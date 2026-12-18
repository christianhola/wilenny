import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';

export type ConnectorToolContext = {
  workspaceId: string;
  userId: string;
};

// One tool exposed by a REST connector service. The tool provider turns these
// definitions into agent tools and applies the write confirmation rule.
export type ConnectorToolDefinition = {
  name: string;
  description: string;
  inputSchema: z.ZodTypeAny;
  isWrite?: boolean;
  execute: (
    args: Record<string, unknown>,
    context: ConnectorToolContext,
  ) => Promise<unknown>;
};

const REST_API_TIMEOUT_MS = 30_000;

const extractErrorMessage = (error: unknown): string => {
  const responseData = (
    error as { response?: { data?: { error?: { message?: string } | string } } }
  )?.response?.data;
  const apiError = responseData?.error;

  if (typeof apiError === 'string') {
    return apiError;
  }

  if (isDefined(apiError?.message)) {
    return apiError.message;
  }

  return error instanceof Error ? error.message : String(error);
};

// Shared base for every per-user REST connector (Google and Gmail). It
// resolves the caller's own decrypted token (refreshing it when expired),
// sends the request through the SSRF-safe HTTP client and reports provider
// errors with their message.
@Injectable()
export class RestMcpProviderService {
  constructor(
    protected readonly secureHttpClientService: SecureHttpClientService,
    protected readonly connectorAccountService: McpConnectorAccountService,
  ) {}

  protected async requestJson<T>({
    appId,
    workspaceId,
    userId,
    method,
    url,
    params,
    data,
    headers,
    responseType,
  }: {
    appId: string;
    workspaceId: string;
    userId: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    url: string;
    params?: Record<string, unknown>;
    data?: unknown;
    headers?: Record<string, string>;
    responseType?: 'json' | 'text';
  }): Promise<T> {
    const provider = getMcpConnectorProvider(appId);

    if (!isDefined(provider) || provider.kind !== 'rest-api') {
      throw new Error(`Connector "${appId}" is not a REST connector`);
    }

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

    const client = this.secureHttpClientService.getHttpClient(
      {
        timeout: REST_API_TIMEOUT_MS,
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      { workspaceId, userId, source: 'mcp-connector' },
    );

    try {
      const response = await client.request<T>({
        method,
        url,
        params,
        data,
        headers,
        responseType,
      });

      return response.data;
    } catch (error) {
      throw new Error(`${appId} request failed: ${extractErrorMessage(error)}`);
    }
  }
}
