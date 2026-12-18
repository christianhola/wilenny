import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'cursor';
const CURSOR_API_BASE_URL = 'https://api.cursor.com';

// Cursor connector: uses the OAuth access token (scope agent:*) as a Bearer
// token against the Cloud Agents API. Creating an agent starts real work on
// the user's repositories, so it is a write tool that needs approval.
@Injectable()
export class CursorApiService extends RestMcpProviderService {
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
        name: 'cursor_list_agents',
        description: 'List the user\'s Cursor Cloud Agents, newest first.',
        inputSchema: z.object({
          limit: z.number().int().min(1).max(100).optional(),
          cursor: z.string().optional().describe('Pagination cursor'),
        }),
        execute: async (args, context) => {
          const { limit, cursor } = args as { limit?: number; cursor?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CURSOR_API_BASE_URL}/v1/agents`,
            params: { limit, cursor },
          });
        },
      },
      {
        name: 'cursor_get_agent',
        description: 'Get the status and details of one Cursor Cloud Agent.',
        inputSchema: z.object({ agentId: z.string() }),
        execute: async (args, context) => {
          const { agentId } = args as { agentId: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CURSOR_API_BASE_URL}/v1/agents/${encodeURIComponent(agentId)}`,
          });
        },
      },
      {
        name: 'cursor_list_projects',
        description: 'List the user\'s Cursor Projects.',
        inputSchema: z.object({
          limit: z.number().int().min(1).max(100).optional(),
          cursor: z.string().optional().describe('Pagination cursor'),
        }),
        execute: async (args, context) => {
          const { limit, cursor } = args as { limit?: number; cursor?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CURSOR_API_BASE_URL}/v1/projects`,
            params: { limit, cursor },
          });
        },
      },
      {
        name: 'cursor_create_agent',
        description:
          'Start a new Cursor Cloud Agent with a prompt on optional repositories. Requires explicit user approval.',
        inputSchema: z.object({
          prompt: z.string().describe('Instruction text for the agent'),
          repos: z
            .array(
              z.object({
                url: z.string().describe('Repository URL'),
                startingRef: z.string().optional().describe('Branch or commit to start from'),
              }),
            )
            .optional(),
          autoCreatePR: z.boolean().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { prompt, repos, autoCreatePR } = args as {
            prompt: string;
            repos?: { url: string; startingRef?: string }[];
            autoCreatePR?: boolean;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${CURSOR_API_BASE_URL}/v1/agents`,
            data: {
              prompt: { text: prompt },
              ...(repos ? { repos } : {}),
              ...(autoCreatePR !== undefined ? { autoCreatePR } : {}),
            },
          });
        },
      },
    ];
  }
}
