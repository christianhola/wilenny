import { Injectable } from '@nestjs/common';

import {
  isDestructiveMcpServerTool,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { fromCallToolResultToToolOutput } from 'src/engine/metadata-modules/mcp-server/utils/from-call-tool-result-to-tool-output.util';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { CanvaApiService } from 'src/modules/mcp-connectors/services/canva-api.service';
import { CursorApiService } from 'src/modules/mcp-connectors/services/cursor-api.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { GmailApiService } from 'src/modules/mcp-connectors/services/gmail-api.service';
import { GoogleCalendarApiService } from 'src/modules/mcp-connectors/services/google-calendar-api.service';
import { GoogleContactsApiService } from 'src/modules/mcp-connectors/services/google-contacts-api.service';
import { GoogleDocsApiService } from 'src/modules/mcp-connectors/services/google-docs-api.service';
import { GoogleDriveApiService } from 'src/modules/mcp-connectors/services/google-drive-api.service';
import { GoogleSheetsApiService } from 'src/modules/mcp-connectors/services/google-sheets-api.service';
import { LinearApiService } from 'src/modules/mcp-connectors/services/linear-api.service';
import { RemoteMcpClientService } from 'src/modules/mcp-connectors/services/remote-mcp-client.service';
import { SupabaseApiService } from 'src/modules/mcp-connectors/services/supabase-api.service';
import { VercelApiService } from 'src/modules/mcp-connectors/services/vercel-api.service';
import { type ConnectorToolDefinition } from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const CONNECTOR_TOOL_ID_PREFIX = 'connector:';
const NOTION_CONNECTOR = 'notion';
const REST_CONNECTOR = 'rest';

const resolveConnectorUserId = (context: ToolContext): string | undefined => {
  if (isDefined(context.userId)) {
    return context.userId;
  }

  const authContext = context.authContext;

  if (
    isDefined(authContext) &&
    (authContext.type === 'user' || authContext.type === 'pendingActivationUser')
  ) {
    return authContext.user.id;
  }

  return undefined;
};

const toToolLabel = (name: string): string =>
  name
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const toNotionToolName = (rawName: string): string => {
  const sanitized = rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  return `notion_${sanitized}`.slice(0, 64);
};

// Exposes the per-user connectors as agent tools under the MCP category:
// Notion remote MCP tools (resolved with the caller's own token) and the
// REST connector tools (Gmail, Calendar, Drive, Docs, Sheets, Contacts).
// It also keeps Twenty's native MCP server tools working by delegating
// them to McpToolProvider, so the MCP category still resolves to one
// provider at dispatch time.
@Injectable()
export class ConnectorToolProvider implements ToolProvider {
  readonly category = ToolCategory.MCP;

  constructor(
    private readonly mcpToolProvider: McpToolProvider,
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly connectorAccountService: McpConnectorAccountService,
    private readonly remoteMcpClientService: RemoteMcpClientService,
    private readonly gmailApiService: GmailApiService,
    private readonly googleCalendarApiService: GoogleCalendarApiService,
    private readonly googleDriveApiService: GoogleDriveApiService,
    private readonly googleDocsApiService: GoogleDocsApiService,
    private readonly googleSheetsApiService: GoogleSheetsApiService,
    private readonly googleContactsApiService: GoogleContactsApiService,
    private readonly canvaApiService: CanvaApiService,
    private readonly vercelApiService: VercelApiService,
    private readonly cursorApiService: CursorApiService,
    private readonly supabaseApiService: SupabaseApiService,
    private readonly linearApiService: LinearApiService,
  ) {}

  async isAvailable(context: ToolContext): Promise<boolean> {
    return (
      (await this.mcpToolProvider.isAvailable(context)) ||
      isDefined(resolveConnectorUserId(context))
    );
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;
    const toolNames = options?.toolNames;

    const nativeAvailable = await this.mcpToolProvider.isAvailable(context);
    const nativeDescriptors = nativeAvailable
      ? await this.mcpToolProvider.generateDescriptors(context, options)
      : [];

    const restDescriptors = this.getRestToolDefinitions()
      .filter(
        (definition) => !isDefined(toolNames) || toolNames.has(definition.name),
      )
      .map((definition) =>
        this.buildRestDescriptor({ definition, includeSchemas }),
      );

    const notionDescriptors = await this.buildNotionDescriptors({
      context,
      includeSchemas,
      toolNames,
    });

    return [...nativeDescriptors, ...restDescriptors, ...notionDescriptors];
  }

  async execute({
    descriptor,
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    if (descriptor.executionRef.kind === 'mcp_server_tool') {
      return this.mcpToolProvider.execute({ descriptor, args, context });
    }

    if (
      descriptor.category !== ToolCategory.MCP ||
      descriptor.executionRef.kind !== 'static' ||
      !descriptor.executionRef.toolId.startsWith(CONNECTOR_TOOL_ID_PREFIX)
    ) {
      throw new Error(`Unknown MCP tool "${descriptor.name}"`);
    }

    const userId = resolveConnectorUserId(context);

    if (!isDefined(userId)) {
      return {
        success: false,
        message: `Tool ${descriptor.name} requires a signed-in user`,
        error:
          'No user on the tool context to resolve the connector token.',
      };
    }

    if (descriptor.isDestructive && context.approvedToolName !== descriptor.name) {
      return {
        success: false,
        message: `Tool ${descriptor.name} requires approval`,
        error: `${descriptor.name} may change data: propose it with ${PROPOSE_TOOL_CALL_TOOL_NAME} and let the user approve it.`,
      };
    }

    const toolId = descriptor.executionRef.toolId.slice(
      CONNECTOR_TOOL_ID_PREFIX.length,
    );
    const separatorIndex = toolId.indexOf(':');
    const connector =
      separatorIndex >= 0 ? toolId.slice(0, separatorIndex) : toolId;
    const rawToolName =
      separatorIndex >= 0 ? toolId.slice(separatorIndex + 1) : '';
    const toolContext = { workspaceId: context.workspaceId, userId };

    try {
      if (connector === NOTION_CONNECTOR) {
        return await this.executeNotionTool({
          context,
          userId,
          rawToolName,
          args,
          toolName: descriptor.name,
        });
      }

      const definition = this.getRestToolDefinitions().find(
        (item) => item.name === descriptor.name,
      );

      if (!isDefined(definition)) {
        return {
          success: false,
          message: `Tool ${descriptor.name} not found`,
          error: 'Unknown connector tool',
        };
      }

      const parsed = definition.inputSchema.safeParse(args);

      if (!parsed.success) {
        return {
          success: false,
          message: `Invalid arguments for ${descriptor.name}`,
          error: parsed.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; '),
        };
      }

      const result = await definition.execute(
        parsed.data as Record<string, unknown>,
        toolContext,
      );

      return {
        success: true,
        message: `${descriptor.name} executed`,
        result: (typeof result === 'object' && result !== null
          ? result
          : { data: result }) as object,
      };
    } catch (error) {
      return {
        success: false,
        message: `${descriptor.name} failed`,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private buildRestDescriptor({
    definition,
    includeSchemas,
  }: {
    definition: ConnectorToolDefinition;
    includeSchemas: boolean;
  }): ToolIndexEntry | ToolDescriptor {
    const entry: ToolIndexEntry = {
      name: definition.name,
      label: toToolLabel(definition.name),
      description: definition.description,
      category: ToolCategory.MCP,
      executionRef: {
        kind: 'static',
        toolId: `${CONNECTOR_TOOL_ID_PREFIX}${REST_CONNECTOR}:${definition.name}`,
      },
      isOpenWorld: true,
      ...(definition.isWrite ? { isDestructive: true } : { isReadOnly: true }),
    };

    return includeSchemas
      ? { ...entry, inputSchema: toToolJsonSchema(definition.inputSchema) }
      : entry;
  }

  private async buildNotionDescriptors({
    context,
    includeSchemas,
    toolNames,
  }: {
    context: ToolContext;
    includeSchemas: boolean;
    toolNames?: Set<string>;
  }): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const userId = resolveConnectorUserId(context);
    const provider = getMcpConnectorProvider(NOTION_CONNECTOR);

    if (
      !isDefined(userId) ||
      !isDefined(provider) ||
      provider.kind !== 'remote-mcp' ||
      !isDefined(provider.mcpUrl)
    ) {
      return [];
    }

    // Skip the remote call when the caller only asks for non-Notion tools.
    if (
      isDefined(toolNames) &&
      ![...toolNames].some((name) => name.startsWith('notion_'))
    ) {
      return [];
    }

    const workspaceId = context.workspaceId;

    try {
      const account = await this.connectorAccountService.findForUser({
        workspaceId,
        userId,
        appId: NOTION_CONNECTOR,
      });

      if (!isDefined(account)) {
        return [];
      }

      const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
        workspaceId,
        userId,
        source: 'mcp-connector',
      });

      const tools = await this.remoteMcpClientService.listToolsForConnector({
        workspaceId,
        userId,
        appId: NOTION_CONNECTOR,
        url: provider.mcpUrl,
        provider,
        httpClient,
      });

      const entries = tools.map((tool) => {
        const name = toNotionToolName(tool.name);
        const isDestructive = isDestructiveMcpServerTool(tool);
        const entry: ToolIndexEntry = {
          name,
          label: `Notion: ${tool.name}`,
          description: tool.description ?? `Notion tool ${tool.name}`,
          category: ToolCategory.MCP,
          executionRef: {
            kind: 'static',
            toolId: `${CONNECTOR_TOOL_ID_PREFIX}${NOTION_CONNECTOR}:${tool.name}`,
          },
          isOpenWorld: true,
          ...(isDestructive
            ? { isDestructive: true }
            : tool.annotations?.readOnlyHint === true
              ? { isReadOnly: true }
              : {}),
        };

        return includeSchemas
          ? { ...entry, inputSchema: tool.inputSchema }
          : entry;
      });

      return entries.filter(
        (entry) => !isDefined(toolNames) || toolNames.has(entry.name),
      );
    } catch {
      return [];
    }
  }

  private async executeNotionTool({
    context,
    userId,
    rawToolName,
    args,
    toolName,
  }: {
    context: ToolContext;
    userId: string;
    rawToolName: string;
    args: Record<string, unknown>;
    toolName: string;
  }): Promise<ToolOutput> {
    const provider = getMcpConnectorProvider(NOTION_CONNECTOR);

    if (
      !isDefined(provider) ||
      provider.kind !== 'remote-mcp' ||
      !isDefined(provider.mcpUrl)
    ) {
      return {
        success: false,
        message: 'Notion is not configured',
        error: 'Missing Notion connector provider configuration.',
      };
    }

    const workspaceId = context.workspaceId;
    const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
      workspaceId,
      userId,
      source: 'mcp-connector',
    });

    const accessToken =
      await this.connectorAccountService.resolveAccessTokenForUser({
        workspaceId,
        userId,
        appId: NOTION_CONNECTOR,
        provider,
        httpClient,
      });

    const result = await this.remoteMcpClientService.callTool({
      workspaceId,
      userId,
      appId: NOTION_CONNECTOR,
      url: provider.mcpUrl,
      accessToken,
      toolName: rawToolName,
      toolArguments: args,
    });

    return fromCallToolResultToToolOutput({ toolName, result });
  }

  private getRestToolDefinitions(): ConnectorToolDefinition[] {
    return [
      ...this.gmailApiService.getToolDefinitions(),
      ...this.googleCalendarApiService.getToolDefinitions(),
      ...this.googleDriveApiService.getToolDefinitions(),
      ...this.googleDocsApiService.getToolDefinitions(),
      ...this.googleSheetsApiService.getToolDefinitions(),
      ...this.googleContactsApiService.getToolDefinitions(),
      ...this.canvaApiService.getToolDefinitions(),
      ...this.vercelApiService.getToolDefinitions(),
      ...this.cursorApiService.getToolDefinitions(),
      ...this.supabaseApiService.getToolDefinitions(),
      ...this.linearApiService.getToolDefinitions(),
    ];
  }
}
