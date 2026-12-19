import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-chat';
const CHAT_BASE_URL = 'https://chat.googleapis.com/v1';

@Injectable()
export class GoogleChatApiService extends RestMcpProviderService {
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
        name: 'chat_list_spaces',
        description: 'List Google Chat spaces the connected user is a member of.',
        inputSchema: z.object({
          pageSize: z.number().int().min(1).max(1000).optional(),
          pageToken: z.string().optional(),
          filter: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { pageSize, pageToken, filter } = args as {
            pageSize?: number;
            pageToken?: string;
            filter?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CHAT_BASE_URL}/spaces`,
            params: { pageSize, pageToken, filter },
          });
        },
      },
      {
        name: 'chat_get_space',
        description: 'Get one Google Chat space by name.',
        inputSchema: z.object({ spaceName: z.string() }),
        execute: async (args, context) => {
          const { spaceName } = args as { spaceName: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CHAT_BASE_URL}/${spaceName}`,
          });
        },
      },
      {
        name: 'chat_list_messages',
        description: 'List messages in a Google Chat space.',
        inputSchema: z.object({
          spaceName: z.string(),
          pageSize: z.number().int().min(1).max(1000).optional(),
          pageToken: z.string().optional(),
          filter: z.string().optional(),
          orderBy: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { spaceName, pageSize, pageToken, filter, orderBy } = args as {
            spaceName: string;
            pageSize?: number;
            pageToken?: string;
            filter?: string;
            orderBy?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CHAT_BASE_URL}/${spaceName}/messages`,
            params: { pageSize, pageToken, filter, orderBy },
          });
        },
      },
      {
        name: 'chat_send_message',
        description: 'Send a text message to a Google Chat space. Requires explicit user approval.',
        inputSchema: z.object({
          spaceName: z.string(),
          text: z.string(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { spaceName, text } = args as { spaceName: string; text: string };
          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${CHAT_BASE_URL}/${spaceName}/messages`,
            data: { text },
          });
        },
      },
    ];
  }
}
