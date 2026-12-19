import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-business-profile';
const ACCOUNT_MGMT_BASE_URL = 'https://mybusinessaccountmanagement.googleapis.com/v1';
const BUSINESS_INFO_BASE_URL = 'https://mybusinessbusinessinformation.googleapis.com/v1';
const REVIEWS_BASE_URL = 'https://mybusiness.googleapis.com/v4';

@Injectable()
export class GoogleBusinessProfileApiService extends RestMcpProviderService {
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
        name: 'businessprofile_list_accounts',
        description: 'List the Google Business Profile accounts the connected user manages.',
        inputSchema: z.object({}),
        execute: async (_args, context) => {
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${ACCOUNT_MGMT_BASE_URL}/accounts`,
          });
        },
      },
      {
        name: 'businessprofile_list_locations',
        description: 'List locations for one Business Profile account.',
        inputSchema: z.object({
          accountName: z.string().describe('Account name, e.g. accounts/123456'),
        }),
        execute: async (args, context) => {
          const { accountName } = args as { accountName: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${BUSINESS_INFO_BASE_URL}/${accountName}/locations`,
          });
        },
      },
      {
        name: 'businessprofile_list_reviews',
        description: 'List reviews for one Business Profile location.',
        inputSchema: z.object({
          accountName: z.string().describe('Account name, e.g. accounts/123456'),
          locationId: z.string().describe('Location id'),
          pageSize: z.number().int().min(1).max(50).optional(),
          pageToken: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { accountName, locationId, pageSize, pageToken } = args as {
            accountName: string;
            locationId: string;
            pageSize?: number;
            pageToken?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${REVIEWS_BASE_URL}/${accountName}/locations/${encodeURIComponent(locationId)}/reviews`,
            params: { pageSize, pageToken },
          });
        },
      },
      {
        name: 'businessprofile_reply_review',
        description: 'Reply to a review on a Business Profile location. Requires explicit user approval.',
        inputSchema: z.object({
          accountName: z.string(),
          locationId: z.string(),
          reviewId: z.string(),
          comment: z.string(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { accountName, locationId, reviewId, comment } = args as {
            accountName: string;
            locationId: string;
            reviewId: string;
            comment: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'PUT',
            url: `${REVIEWS_BASE_URL}/${accountName}/locations/${encodeURIComponent(locationId)}/reviews/${encodeURIComponent(reviewId)}/reply`,
            data: { comment },
          });
        },
      },
    ];
  }
}
