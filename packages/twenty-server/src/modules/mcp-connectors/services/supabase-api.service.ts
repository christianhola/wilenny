import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'supabase';
const SUPABASE_API_BASE_URL = 'https://api.supabase.com/v1';

// Supabase connector: the OAuth token acts on behalf of the Supabase user
// against the Management API. The read-only SQL endpoint is exposed as a
// read tool; arbitrary SQL runs through the write tool and needs approval.
@Injectable()
export class SupabaseApiService extends RestMcpProviderService {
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
        name: 'supabase_list_projects',
        description: 'List the Supabase projects the user can access.',
        inputSchema: z.object({}),
        execute: async (_args, context) =>
          this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SUPABASE_API_BASE_URL}/projects`,
          }),
      },
      {
        name: 'supabase_get_project',
        description: 'Get metadata of one Supabase project by ref.',
        inputSchema: z.object({ ref: z.string().describe('Supabase project ref') }),
        execute: async (args, context) => {
          const { ref } = args as { ref: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SUPABASE_API_BASE_URL}/projects/${encodeURIComponent(ref)}`,
          });
        },
      },
      {
        name: 'supabase_list_organizations',
        description: 'List the Supabase organizations of the user.',
        inputSchema: z.object({}),
        execute: async (_args, context) =>
          this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SUPABASE_API_BASE_URL}/organizations`,
          }),
      },
      {
        name: 'supabase_read_only_query',
        description:
          'Run a read-only SQL query on a Supabase project database. All tables must be schema qualified (e.g. public.my_table).',
        inputSchema: z.object({
          ref: z.string().describe('Supabase project ref'),
          query: z.string().describe('Read-only SQL query'),
          parameters: z.array(z.unknown()).optional(),
        }),
        execute: async (args, context) => {
          const { ref, query, parameters } = args as {
            ref: string;
            query: string;
            parameters?: unknown[];
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${SUPABASE_API_BASE_URL}/projects/${encodeURIComponent(ref)}/database/query/read-only`,
            data: { query, ...(parameters ? { parameters } : {}) },
          });
        },
      },
      {
        name: 'supabase_run_sql',
        description:
          'Run an arbitrary SQL query on a Supabase project database. Requires explicit user approval.',
        inputSchema: z.object({
          ref: z.string().describe('Supabase project ref'),
          query: z.string().describe('SQL query to execute'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { ref, query } = args as { ref: string; query: string };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${SUPABASE_API_BASE_URL}/projects/${encodeURIComponent(ref)}/database/query`,
            data: { query },
          });
        },
      },
    ];
  }
}
