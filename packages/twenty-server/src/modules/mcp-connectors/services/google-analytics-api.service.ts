import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-analytics';
const ADMIN_BASE_URL = 'https://analyticsadmin.googleapis.com/v1beta';
const DATA_BASE_URL = 'https://analyticsdata.googleapis.com/v1beta';

@Injectable()
export class GoogleAnalyticsApiService extends RestMcpProviderService {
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
        name: 'analytics_list_accounts',
        description: 'List the Google Analytics accounts accessible by the connected user.',
        inputSchema: z.object({}),
        execute: async (_args, context) => {
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ADMIN_BASE_URL}/accounts`,
          });
        },
      },
      {
        name: 'analytics_list_properties',
        description: 'List the Google Analytics 4 properties for one account.',
        inputSchema: z.object({
          account: z.string().describe('Account resource name, e.g. accounts/123456'),
        }),
        execute: async (args, context) => {
          const { account } = args as { account: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ADMIN_BASE_URL}/${account}/properties`,
          });
        },
      },
      {
        name: 'analytics_run_report',
        description: 'Run a GA4 report for a property with metrics and dimensions.',
        inputSchema: z.object({
          propertyId: z.string().describe('Numeric GA4 property id'),
          startDate: z.string().describe('Start date YYYY-MM-DD or relative like 7daysAgo'),
          endDate: z.string().describe('End date YYYY-MM-DD or today'),
          metrics: z.array(z.string()).min(1).describe('Metric names, e.g. activeUsers'),
          dimensions: z.array(z.string()).optional().describe('Dimension names'),
          limit: z.number().int().min(1).max(100000).optional(),
        }),
        execute: async (args, context) => {
          const { propertyId, startDate, endDate, metrics, dimensions, limit } =
            args as {
              propertyId: string;
              startDate: string;
              endDate: string;
              metrics: string[];
              dimensions?: string[];
              limit?: number;
            };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${DATA_BASE_URL}/properties/${encodeURIComponent(propertyId)}:runReport`,
            data: {
              dateRanges: [{ startDate, endDate }],
              metrics: metrics.map((name) => ({ name })),
              ...(dimensions && dimensions.length > 0 && {
                dimensions: dimensions.map((name) => ({ name })),
              }),
              ...(limit !== undefined && { limit }),
            },
          });
        },
      },
    ];
  }
}
