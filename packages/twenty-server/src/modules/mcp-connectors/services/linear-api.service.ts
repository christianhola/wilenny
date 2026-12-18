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

const APP_ID = 'linear';
const LINEAR_GRAPHQL_URL = 'https://api.linear.app/graphql';

type LinearGraphQlResponse<TData> = {
  data?: TData;
  errors?: { message?: string }[];
};

// Linear connector: OAuth token (scopes read / write) sent as Bearer to the
// GraphQL API. GraphQL errors come back with HTTP 200, so they are checked
// and surfaced explicitly.
@Injectable()
export class LinearApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    return [
      {
        name: 'linear_list_issues',
        description: 'List Linear issues, newest activity first. Optionally filter by team.',
        inputSchema: z.object({
          first: z.number().int().min(1).max(100).optional(),
          teamId: z.string().optional().describe('Linear team id'),
        }),
        execute: async (args, context) => {
          const { first, teamId } = args as { first?: number; teamId?: string };
          const query = isDefined(teamId)
            ? `query Issues($first: Int!, $teamId: ID!) {
                issues(first: $first, filter: { team: { id: { eq: $teamId } } }) {
                  nodes { id identifier title priority updatedAt url state { id name } assignee { id name } team { id key name } }
                }
              }`
            : `query Issues($first: Int!) {
                issues(first: $first) {
                  nodes { id identifier title priority updatedAt url state { id name } assignee { id name } team { id key name } }
                }
              }`;

          return this.graphql({
            context,
            query,
            variables: isDefined(teamId)
              ? { first: first ?? 20, teamId }
              : { first: first ?? 20 },
          });
        },
      },
      {
        name: 'linear_get_issue',
        description: 'Get one Linear issue with its description and latest comments.',
        inputSchema: z.object({ issueId: z.string().describe('Issue id or identifier') }),
        execute: async (args, context) => {
          const { issueId } = args as { issueId: string };

          return this.graphql({
            context,
            query: `query Issue($id: String!) {
              issue(id: $id) {
                id identifier title description priority createdAt updatedAt url
                state { id name }
                assignee { id name }
                team { id key name }
                comments(first: 20) { nodes { id body createdAt user { name } } }
              }
            }`,
            variables: { id: issueId },
          });
        },
      },
      {
        name: 'linear_list_teams',
        description: 'List the Linear teams visible to the user.',
        inputSchema: z.object({}),
        execute: async (_args, context) =>
          this.graphql({
            context,
            query: `query Teams { teams { nodes { id key name } } }`,
          }),
      },
      {
        name: 'linear_create_issue',
        description: 'Create a new Linear issue. Requires explicit user approval.',
        inputSchema: z.object({
          teamId: z.string().describe('Linear team id'),
          title: z.string(),
          description: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { teamId, title, description } = args as {
            teamId: string;
            title: string;
            description?: string;
          };

          return this.graphql({
            context,
            query: `mutation IssueCreate($input: IssueCreateInput!) {
              issueCreate(input: $input) { success issue { id identifier title url } }
            }`,
            variables: {
              input: { teamId, title, ...(description ? { description } : {}) },
            },
          });
        },
      },
      {
        name: 'linear_add_comment',
        description: 'Add a comment to a Linear issue. Requires explicit user approval.',
        inputSchema: z.object({
          issueId: z.string(),
          body: z.string(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { issueId, body } = args as { issueId: string; body: string };

          return this.graphql({
            context,
            query: `mutation CommentCreate($input: CommentCreateInput!) {
              commentCreate(input: $input) { success comment { id body } }
            }`,
            variables: { input: { issueId, body } },
          });
        },
      },
    ];
  }

  private async graphql<TData>({
    context,
    query,
    variables,
  }: {
    context: ConnectorToolContext;
    query: string;
    variables?: Record<string, unknown>;
  }): Promise<TData> {
    const response = await this.requestJson<LinearGraphQlResponse<TData>>({
      appId: APP_ID,
      workspaceId: context.workspaceId,
      userId: context.userId,
      method: 'POST',
      url: LINEAR_GRAPHQL_URL,
      headers: { 'Content-Type': 'application/json' },
      data: { query, ...(variables ? { variables } : {}) },
    });

    if (isDefined(response.errors) && response.errors.length > 0) {
      throw new Error(
        `Linear GraphQL error: ${response.errors
          .map((error) => error.message ?? 'Unknown error')
          .join('; ')}`,
      );
    }

    if (!isDefined(response.data)) {
      throw new Error('Linear returned no data');
    }

    return response.data;
  }
}
