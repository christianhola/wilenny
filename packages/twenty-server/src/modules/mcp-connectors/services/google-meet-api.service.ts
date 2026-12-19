import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-meet';
const MEET_BASE_URL = 'https://meet.googleapis.com/v2';

@Injectable()
export class GoogleMeetApiService extends RestMcpProviderService {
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
        name: 'meet_create_space',
        description: 'Create a new Google Meet space. Requires explicit user approval.',
        inputSchema: z.object({}),
        isWrite: true,
        execute: async (_args, context) => {
          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${MEET_BASE_URL}/spaces`,
            data: {},
          });
        },
      },
      {
        name: 'meet_get_space',
        description: 'Get a Google Meet space by its resource name.',
        inputSchema: z.object({
          spaceName: z.string().describe('Space resource name, e.g. spaces/abc123'),
        }),
        execute: async (args, context) => {
          const { spaceName } = args as { spaceName: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${MEET_BASE_URL}/${spaceName}`,
          });
        },
      },
      {
        name: 'meet_list_conference_records',
        description: 'List conference records (past meetings) for the connected user.',
        inputSchema: z.object({
          pageSize: z.number().int().min(1).max(100).optional(),
          pageToken: z.string().optional(),
          filter: z.string().optional().describe('Filter expression'),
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
            url: `${MEET_BASE_URL}/conferenceRecords`,
            params: { pageSize, pageToken, filter },
          });
        },
      },
      {
        name: 'meet_get_conference_record',
        description: 'Get one conference record by name.',
        inputSchema: z.object({
          conferenceRecordName: z.string(),
        }),
        execute: async (args, context) => {
          const { conferenceRecordName } = args as { conferenceRecordName: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${MEET_BASE_URL}/${conferenceRecordName}`,
          });
        },
      },
    ];
  }
}
