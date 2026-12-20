import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'notion';
const NOTION_API_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

// Notion connector: the OAuth token saved at api.notion.com/v1/oauth/token
// is a Notion public API token, so the tools call the Notion REST API
// (api.notion.com/v1) with Bearer auth and the required Notion-Version
// header. Write tools are flagged so the tool provider asks for approval.
@Injectable()
export class NotionApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    const request = (
      context: ConnectorToolContext,
      args: {
        method: 'GET' | 'POST' | 'PATCH';
        url: string;
        params?: Record<string, unknown>;
        data?: unknown;
      },
    ) =>
      this.requestJson({
        appId: APP_ID,
        workspaceId: context.workspaceId,
        userId: context.userId,
        method: args.method,
        url: `${NOTION_API_BASE_URL}${args.url}`,
        params: args.params,
        data: args.data,
        headers: {
          'Notion-Version': NOTION_VERSION,
          'Content-Type': 'application/json',
        },
      });

    return [
      {
        name: 'notion_search',
        description:
          'Search Notion pages and databases shared with the integration. Optionally filter by object type.',
        inputSchema: z.object({
          query: z.string().optional().describe('Text to search for'),
          filter: z
            .enum(['page', 'database'])
            .optional()
            .describe('Only return pages or databases'),
          pageSize: z.number().int().min(1).max(100).optional(),
          startCursor: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { query, filter, pageSize, startCursor } = args as {
            query?: string;
            filter?: 'page' | 'database';
            pageSize?: number;
            startCursor?: string;
          };

          return request(context, {
            method: 'POST',
            url: '/search',
            data: {
              ...(isDefined(query) ? { query } : {}),
              ...(isDefined(filter)
                ? { filter: { property: 'object', value: filter } }
                : {}),
              ...(isDefined(pageSize) ? { page_size: pageSize } : {}),
              ...(isDefined(startCursor) ? { start_cursor: startCursor } : {}),
            },
          });
        },
      },
      {
        name: 'notion_get_page',
        description: 'Get one Notion page, including its properties.',
        inputSchema: z.object({
          pageId: z.string().describe('Notion page id'),
        }),
        execute: async (args, context) => {
          const { pageId } = args as { pageId: string };

          return request(context, {
            method: 'GET',
            url: `/pages/${encodeURIComponent(pageId)}`,
          });
        },
      },
      {
        name: 'notion_list_block_children',
        description:
          'List the child blocks of a Notion page or block, in document order.',
        inputSchema: z.object({
          blockId: z.string().describe('Page id or block id'),
          pageSize: z.number().int().min(1).max(100).optional(),
          startCursor: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { blockId, pageSize, startCursor } = args as {
            blockId: string;
            pageSize?: number;
            startCursor?: string;
          };

          return request(context, {
            method: 'GET',
            url: `/blocks/${encodeURIComponent(blockId)}/children`,
            params: {
              ...(isDefined(pageSize) ? { page_size: pageSize } : {}),
              ...(isDefined(startCursor) ? { start_cursor: startCursor } : {}),
            },
          });
        },
      },
      {
        name: 'notion_query_database',
        description:
          'Query a Notion database. Supports Notion filter and sorts objects.',
        inputSchema: z.object({
          databaseId: z.string().describe('Notion database id'),
          filter: z
            .record(z.string(), z.unknown())
            .optional()
            .describe('Notion filter object'),
          sorts: z
            .array(z.record(z.string(), z.unknown()))
            .optional()
            .describe('Notion sorts array'),
          pageSize: z.number().int().min(1).max(100).optional(),
          startCursor: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { databaseId, filter, sorts, pageSize, startCursor } = args as {
            databaseId: string;
            filter?: Record<string, unknown>;
            sorts?: Record<string, unknown>[];
            pageSize?: number;
            startCursor?: string;
          };

          return request(context, {
            method: 'POST',
            url: `/databases/${encodeURIComponent(databaseId)}/query`,
            data: {
              ...(isDefined(filter) ? { filter } : {}),
              ...(isDefined(sorts) ? { sorts } : {}),
              ...(isDefined(pageSize) ? { page_size: pageSize } : {}),
              ...(isDefined(startCursor) ? { start_cursor: startCursor } : {}),
            },
          });
        },
      },
      {
        name: 'notion_create_page',
        description:
          'Create a Notion page inside a page or a database. Requires explicit user approval.',
        inputSchema: z.object({
          parentPageId: z
            .string()
            .optional()
            .describe('Parent page id (use this or parentDatabaseId)'),
          parentDatabaseId: z
            .string()
            .optional()
            .describe('Parent database id (use this or parentPageId)'),
          title: z
            .string()
            .optional()
            .describe('Page title when the parent is a page'),
          properties: z
            .record(z.string(), z.unknown())
            .optional()
            .describe('Notion properties object'),
          children: z
            .array(z.record(z.string(), z.unknown()))
            .optional()
            .describe('Initial child blocks'),
          icon: z
            .record(z.string(), z.unknown())
            .optional()
            .describe('Notion icon object'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const {
            parentPageId,
            parentDatabaseId,
            title,
            properties,
            children,
            icon,
          } = args as {
            parentPageId?: string;
            parentDatabaseId?: string;
            title?: string;
            properties?: Record<string, unknown>;
            children?: Record<string, unknown>[];
            icon?: Record<string, unknown>;
          };

          if (isDefined(parentPageId) === isDefined(parentDatabaseId)) {
            throw new Error(
              'Provide exactly one of parentPageId or parentDatabaseId',
            );
          }

          const resolvedProperties =
            properties ??
            (isDefined(title)
              ? { title: { title: [{ text: { content: title } }] } }
              : undefined);

          return request(context, {
            method: 'POST',
            url: '/pages',
            data: {
              parent: isDefined(parentPageId)
                ? { page_id: parentPageId }
                : { database_id: parentDatabaseId },
              ...(isDefined(resolvedProperties)
                ? { properties: resolvedProperties }
                : {}),
              ...(isDefined(children) ? { children } : {}),
              ...(isDefined(icon) ? { icon } : {}),
            },
          });
        },
      },
      {
        name: 'notion_append_block',
        description:
          'Append child blocks to a Notion page or block. Requires explicit user approval.',
        inputSchema: z.object({
          blockId: z.string().describe('Page id or block id to append to'),
          children: z
            .array(z.record(z.string(), z.unknown()))
            .describe('Notion block objects to append'),
          after: z
            .string()
            .optional()
            .describe('Optional block id to insert after'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { blockId, children, after } = args as {
            blockId: string;
            children: Record<string, unknown>[];
            after?: string;
          };

          return request(context, {
            method: 'PATCH',
            url: `/blocks/${encodeURIComponent(blockId)}/children`,
            data: {
              children,
              ...(isDefined(after) ? { after } : {}),
            },
          });
        },
      },
    ];
  }
}
