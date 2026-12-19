import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-admin';
const ADMIN_DIRECTORY_BASE_URL = 'https://admin.googleapis.com/admin/directory/v1';

@Injectable()
export class GoogleAdminApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    const ctx = (context: ConnectorToolContext) => ({
      appId: APP_ID,
      workspaceId: context.workspaceId,
      userId: context.userId,
    });

    return [
      {
        name: 'admin_list_users',
        description: 'List users in a Google Workspace domain (requires admin privileges).',
        inputSchema: z.object({
          domain: z.string().optional().describe('Workspace domain, e.g. example.com'),
          maxResults: z.number().int().min(1).max(500).optional(),
          pageToken: z.string().optional(),
          query: z.string().optional().describe('Free-text query'),
        }),
        execute: async (args, context) => {
          const { domain, maxResults, pageToken, query } = args as {
            domain?: string;
            maxResults?: number;
            pageToken?: string;
            query?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ADMIN_DIRECTORY_BASE_URL}/users`,
            params: { domain, maxResults, pageToken, query },
          });
        },
      },
      {
        name: 'admin_get_user',
        description: 'Get one Google Workspace user by key (email or id).',
        inputSchema: z.object({ userKey: z.string() }),
        execute: async (args, context) => {
          const { userKey } = args as { userKey: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ADMIN_DIRECTORY_BASE_URL}/users/${encodeURIComponent(userKey)}`,
          });
        },
      },
      {
        name: 'admin_list_groups',
        description: 'List groups in a Google Workspace domain.',
        inputSchema: z.object({
          domain: z.string().optional(),
          maxResults: z.number().int().min(1).max(200).optional(),
          pageToken: z.string().optional(),
          query: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { domain, maxResults, pageToken, query } = args as {
            domain?: string;
            maxResults?: number;
            pageToken?: string;
            query?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ADMIN_DIRECTORY_BASE_URL}/groups`,
            params: { domain, maxResults, pageToken, query },
          });
        },
      },
    ];
  }
}
