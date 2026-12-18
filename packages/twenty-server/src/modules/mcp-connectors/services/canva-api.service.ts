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

const APP_ID = 'canva';
const CANVA_API_BASE_URL = 'https://api.canva.com/rest/v1';

// Canva has no public MCP endpoint: the connector wraps the Connect REST
// API as tools. Every call uses the calling user's own OAuth token
// (appId "canva"); write tools require explicit approval.
@Injectable()
export class CanvaApiService extends RestMcpProviderService {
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
        name: 'canva_list_designs',
        description: 'List or search the user\'s Canva designs (metadata).',
        inputSchema: z.object({
          query: z.string().optional().describe('Search term to filter designs'),
          continuation: z
            .string()
            .optional()
            .describe('Pagination token from a previous response'),
          ownership: z
            .enum(['any', 'owned', 'shared'])
            .optional()
            .describe('Filter by ownership: any, owned or shared'),
        }),
        execute: async (args, context) => {
          const { query, continuation, ownership } = args as {
            query?: string;
            continuation?: string;
            ownership?: 'any' | 'owned' | 'shared';
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CANVA_API_BASE_URL}/designs`,
            params: { query, continuation, ownership },
          });
        },
      },
      {
        name: 'canva_get_design',
        description: 'Get metadata of one Canva design by id.',
        inputSchema: z.object({ designId: z.string() }),
        execute: async (args, context) => {
          const { designId } = args as { designId: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CANVA_API_BASE_URL}/designs/${encodeURIComponent(designId)}`,
          });
        },
      },
      {
        name: 'canva_get_design_pages',
        description: 'List the pages (with thumbnails) of a Canva design.',
        inputSchema: z.object({
          designId: z.string(),
          offset: z.number().int().min(1).max(500).optional(),
          limit: z.number().int().min(1).max(200).optional(),
        }),
        execute: async (args, context) => {
          const { designId, offset, limit } = args as {
            designId: string;
            offset?: number;
            limit?: number;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CANVA_API_BASE_URL}/designs/${encodeURIComponent(designId)}/pages`,
            params: { offset, limit },
          });
        },
      },
      {
        name: 'canva_create_design',
        description:
          'Create a new blank Canva design from a preset name or custom width and height. Requires explicit user approval.',
        inputSchema: z.object({
          preset: z
            .string()
            .optional()
            .describe('Preset design name, e.g. "Presentation" or "Instagram Post"'),
          width: z.number().int().min(40).max(8000).optional(),
          height: z.number().int().min(40).max(8000).optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { preset, width, height } = args as {
            preset?: string;
            width?: number;
            height?: number;
          };

          let designType:
            | { type: 'preset'; name: string }
            | { type: 'custom'; width: number; height: number };

          if (isDefined(preset) && preset.trim() !== '') {
            designType = { type: 'preset', name: preset };
          } else if (isDefined(width) && isDefined(height)) {
            designType = { type: 'custom', width, height };
          } else {
            throw new Error('Provide a preset name, or both width and height');
          }

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${CANVA_API_BASE_URL}/designs`,
            data: { design_type: designType },
          });
        },
      },
    ];
  }
}
