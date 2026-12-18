import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'vercel';
const VERCEL_API_BASE_URL = 'https://api.vercel.com';

// Vercel connector: the OAuth access token (from Sign in with Vercel) is
// sent as a Bearer token to the REST API. Team-owned resources need the
// optional teamId parameter.
@Injectable()
export class VercelApiService extends RestMcpProviderService {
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
        name: 'vercel_list_projects',
        description: 'List Vercel projects of the authenticated user or team.',
        inputSchema: z.object({
          limit: z.number().int().min(1).max(100).optional(),
          search: z.string().optional().describe('Search projects by name'),
          teamId: z.string().optional().describe('Team id or slug for team resources'),
        }),
        execute: async (args, context) => {
          const { limit, search, teamId } = args as {
            limit?: number;
            search?: string;
            teamId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${VERCEL_API_BASE_URL}/v10/projects`,
            params: { limit, search, teamId },
          });
        },
      },
      {
        name: 'vercel_get_project',
        description: 'Get details of one Vercel project by id or name.',
        inputSchema: z.object({
          idOrName: z.string(),
          teamId: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { idOrName, teamId } = args as {
            idOrName: string;
            teamId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${VERCEL_API_BASE_URL}/v9/projects/${encodeURIComponent(idOrName)}`,
            params: { teamId },
          });
        },
      },
      {
        name: 'vercel_list_deployments',
        description: 'List Vercel deployments, optionally filtered by project.',
        inputSchema: z.object({
          projectId: z.string().optional(),
          target: z.enum(['production', 'staging', 'preview']).optional(),
          limit: z.number().int().min(1).max(100).optional(),
          teamId: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { projectId, target, limit, teamId } = args as {
            projectId?: string;
            target?: 'production' | 'staging' | 'preview';
            limit?: number;
            teamId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${VERCEL_API_BASE_URL}/v7/deployments`,
            params: { projectId, target, limit, teamId },
          });
        },
      },
      {
        name: 'vercel_get_deployment',
        description: 'Get details and status of a Vercel deployment by id or URL.',
        inputSchema: z.object({
          idOrUrl: z.string(),
          teamId: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { idOrUrl, teamId } = args as {
            idOrUrl: string;
            teamId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${VERCEL_API_BASE_URL}/v13/deployments/${encodeURIComponent(idOrUrl)}`,
            params: { teamId },
          });
        },
      },
      {
        name: 'vercel_create_deployment',
        description:
          'Create a new Vercel deployment (redeploy an existing deployment or deploy a git ref). Requires explicit user approval.',
        inputSchema: z.object({
          name: z.string().describe('Project name for the deployment'),
          deploymentId: z
            .string()
            .optional()
            .describe('Existing deployment id to redeploy'),
          gitSource: z
            .object({
              type: z.enum(['github', 'gitlab', 'bitbucket']),
              repoId: z.string(),
              ref: z.string(),
              sha: z.string().optional(),
            })
            .optional()
            .describe('Git source when deploying a repository ref'),
          teamId: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { name, deploymentId, gitSource, teamId } = args as {
            name: string;
            deploymentId?: string;
            gitSource?: {
              type: 'github' | 'gitlab' | 'bitbucket';
              repoId: string;
              ref: string;
              sha?: string;
            };
            teamId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${VERCEL_API_BASE_URL}/v13/deployments`,
            params: { teamId },
            data: {
              name,
              ...(deploymentId ? { deploymentId } : {}),
              ...(gitSource ? { gitSource } : {}),
            },
          });
        },
      },
    ];
  }
}
