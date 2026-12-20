import { Injectable } from '@nestjs/common';

import { PROPOSE_TOOL_CALL_TOOL_NAME, ToolCategory } from 'twenty-shared/ai';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
import { RemoteMcpClientService } from 'src/modules/mcp-connectors/services/remote-mcp-client.service';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { CanvaApiService } from 'src/modules/mcp-connectors/services/canva-api.service';
import { CursorApiService } from 'src/modules/mcp-connectors/services/cursor-api.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { GmailApiService } from 'src/modules/mcp-connectors/services/gmail-api.service';
import { GoogleCalendarApiService } from 'src/modules/mcp-connectors/services/google-calendar-api.service';
import { GoogleContactsApiService } from 'src/modules/mcp-connectors/services/google-contacts-api.service';
import { GoogleDocsApiService } from 'src/modules/mcp-connectors/services/google-docs-api.service';
import { GoogleDriveApiService } from 'src/modules/mcp-connectors/services/google-drive-api.service';
import { GoogleAdminApiService } from 'src/modules/mcp-connectors/services/google-admin-api.service';
import { GoogleAnalyticsApiService } from 'src/modules/mcp-connectors/services/google-analytics-api.service';
import { GoogleAppsScriptApiService } from 'src/modules/mcp-connectors/services/google-apps-script-api.service';
import { GoogleBusinessProfileApiService } from 'src/modules/mcp-connectors/services/google-business-profile-api.service';
import { GoogleChatApiService } from 'src/modules/mcp-connectors/services/google-chat-api.service';
import { GoogleFormsApiService } from 'src/modules/mcp-connectors/services/google-forms-api.service';
import { GoogleMeetApiService } from 'src/modules/mcp-connectors/services/google-meet-api.service';
import { GoogleSheetsApiService } from 'src/modules/mcp-connectors/services/google-sheets-api.service';
import { GoogleSlidesApiService } from 'src/modules/mcp-connectors/services/google-slides-api.service';
import { LinearApiService } from 'src/modules/mcp-connectors/services/linear-api.service';
import { NotionApiService } from 'src/modules/mcp-connectors/services/notion-api.service';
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

// Exposes the per-user connectors as agent tools under the MCP category:
// the Notion REST API tools (only when the caller has a Notion account) and
// the other REST connector tools (Gmail, Calendar, Drive, Docs, Sheets,
// Contacts, Canva, Vercel, Cursor, Supabase, Linear).
// It also keeps Twenty's native MCP server tools working by delegating
// them to McpToolProvider, so the MCP category still resolves to one
// provider at dispatch time.
@Injectable()
export class ConnectorToolProvider implements ToolProvider {
  readonly category = ToolCategory.MCP;

  constructor(
    private readonly mcpToolProvider: McpToolProvider,
    private readonly remoteMcpClientService: RemoteMcpClientService,
    private readonly connectorAccountService: McpConnectorAccountService,
    private readonly gmailApiService: GmailApiService,
    private readonly googleCalendarApiService: GoogleCalendarApiService,
    private readonly googleDriveApiService: GoogleDriveApiService,
    private readonly googleDocsApiService: GoogleDocsApiService,
    private readonly googleAdminApiService: GoogleAdminApiService,
    private readonly googleAnalyticsApiService: GoogleAnalyticsApiService,
    private readonly googleAppsScriptApiService: GoogleAppsScriptApiService,
    private readonly googleBusinessProfileApiService: GoogleBusinessProfileApiService,
    private readonly googleChatApiService: GoogleChatApiService,
    private readonly googleFormsApiService: GoogleFormsApiService,
    private readonly googleMeetApiService: GoogleMeetApiService,
    private readonly googleSheetsApiService: GoogleSheetsApiService,
    private readonly googleSlidesApiService: GoogleSlidesApiService,
    private readonly googleContactsApiService: GoogleContactsApiService,
    private readonly canvaApiService: CanvaApiService,
    private readonly vercelApiService: VercelApiService,
    private readonly cursorApiService: CursorApiService,
    private readonly supabaseApiService: SupabaseApiService,
    private readonly linearApiService: LinearApiService,
    private readonly notionApiService: NotionApiService,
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

    const connectedAppIds = await this.resolveConnectedAppIds(context);

    const restDescriptors = this.getRestToolDefinitions(connectedAppIds)
      .filter(
        (definition) => !isDefined(toolNames) || toolNames.has(definition.name),
      )
      .map((definition) =>
        this.buildConnectorDescriptor({
          definition,
          includeSchemas,
          connector: REST_CONNECTOR,
        }),
      );

    const notionDescriptors = await this.buildNotionDescriptors({
      context,
      includeSchemas,
      toolNames,
    });

    const remoteDescriptors = await this.buildRemoteMcpDescriptors({
      context,
      includeSchemas,
      toolNames,
      connectedAppIds,
    });

    return [
      ...nativeDescriptors,
      ...restDescriptors,
      ...notionDescriptors,
      ...remoteDescriptors,
    ];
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

    const connectedAppIds = await this.resolveConnectedAppIds(context);

    try {
      // Refuse execution when the connector is not connected for this user.
      if (connector === NOTION_CONNECTOR && !connectedAppIds.has(NOTION_CONNECTOR)) {
        return {
          success: false,
          message: `Tool ${descriptor.name} requires a connected Notion account`,
          error: 'No notion connection for this user.',
        };
      }

      if (
        connector === REST_CONNECTOR &&
        !this.getRestToolDefinitions(connectedAppIds)
          .some((definition) => definition.name === rawToolName)
      ) {
        return {
          success: false,
          message: `Tool ${descriptor.name} requires a connected account`,
          error: 'No connection for this connector.',
        };
      }

      const provider = getMcpConnectorProvider(connector);

      if (provider?.kind === 'remote-mcp' && provider.mcpUrl) {
        try {
          const result = await this.remoteMcpClientService.callToolForRemoteConnector({
            workspaceId: context.workspaceId,
            userId,
            appId: connector,
            provider,
            mcpUrl: provider.mcpUrl,
            toolName: rawToolName,
            toolArguments: (args ?? {}) as Record<string, unknown>,
          });

          return {
            success: true,
            message: `${descriptor.name} executed`,
            result: result as any,
          };
        } catch (error) {
          return {
            success: false,
            message: `${descriptor.name} failed`,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }

      const definitions =
        connector === NOTION_CONNECTOR
          ? this.notionApiService.getToolDefinitions()
          : this.getRestToolDefinitions(connectedAppIds);
      const definition = definitions.find(
        (item) => item.name === rawToolName,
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

  // Maps a connector tool name to the appId of the connector that owns it.
  // Used by the deferred-auth gateway to decide whether a tool call needs a
  // connection before execution. Returns undefined for non-connector tools.
  getConnectorAppIdForTool(toolName: string): string | undefined {
    if (
      this.notionApiService.getToolDefinitions().some((d) => d.name === toolName)
    ) {
      return NOTION_CONNECTOR;
    }

    const restChecks: Array<[
      string,
      { getToolDefinitions(): ConnectorToolDefinition[] },
    ]> = [
      ['gmail', this.gmailApiService],
      ['google-calendar', this.googleCalendarApiService],
      ['gdrive', this.googleDriveApiService],
      ['google-docs', this.googleDocsApiService],
      ['google-sheets', this.googleSheetsApiService],
      ['google-contacts', this.googleContactsApiService],
      ['google-admin', this.googleAdminApiService],
      ['google-analytics', this.googleAnalyticsApiService],
      ['google-apps-script', this.googleAppsScriptApiService],
      ['google-business-profile', this.googleBusinessProfileApiService],
      ['google-chat', this.googleChatApiService],
      ['google-forms', this.googleFormsApiService],
      ['google-meet', this.googleMeetApiService],
      ['google-slides', this.googleSlidesApiService],
      ['canva', this.canvaApiService],
      ['vercel', this.vercelApiService],
      ['cursor', this.cursorApiService],
      ['supabase', this.supabaseApiService],
      ['linear', this.linearApiService],
    ];

    for (const [appId, service] of restChecks) {
      if (service.getToolDefinitions().some((d) => d.name === toolName)) {
        return appId;
      }
    }

    // Remote MCP connectors expose tools named "<appId>_<toolName>".
    const underscoreIndex = toolName.indexOf('_');
    if (underscoreIndex > 0) {
      const candidateAppId = toolName.slice(0, underscoreIndex);
      const provider = getMcpConnectorProvider(candidateAppId);
      if (provider?.kind === 'remote-mcp') {
        return candidateAppId;
      }
    }

    return undefined;
  }

  private buildConnectorDescriptor({
    definition,
    includeSchemas,
    connector,
  }: {
    definition: ConnectorToolDefinition;
    includeSchemas: boolean;
    connector: string;
  }): ToolIndexEntry | ToolDescriptor {
    const entry: ToolIndexEntry = {
      name: definition.name,
      label: toToolLabel(definition.name),
      description: definition.description,
      category: ToolCategory.MCP,
      executionRef: {
        kind: 'static',
        toolId: `${CONNECTOR_TOOL_ID_PREFIX}${connector}:${definition.name}`,
      },
      isOpenWorld: true,
      ...(definition.isWrite ? { isDestructive: true } : { isReadOnly: true }),
    };

    return includeSchemas
      ? { ...entry, inputSchema: toToolJsonSchema(definition.inputSchema) }
      : entry;
  }

  private async buildRemoteMcpDescriptors({
    context,
    includeSchemas,
    toolNames,
    connectedAppIds,
  }: {
    context: ToolContext;
    includeSchemas: boolean;
    toolNames?: Set<string>;
    connectedAppIds?: Set<string>;
  }): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const userId = resolveConnectorUserId(context);
    if (!isDefined(userId) || !connectedAppIds) {
      return [];
    }

    const remoteAppIds = [...connectedAppIds].filter((appId) => {
      const provider = getMcpConnectorProvider(appId);
      return provider?.kind === 'remote-mcp' && isNonEmptyString(provider.mcpUrl);
    });

    const descriptors: (ToolIndexEntry | ToolDescriptor)[] = [];

    for (const appId of remoteAppIds) {
      const provider = getMcpConnectorProvider(appId);
      if (!provider?.mcpUrl) {
        continue;
      }

      try {
        const tools = await this.remoteMcpClientService.listToolsForRemoteConnector({
          workspaceId: context.workspaceId,
          userId,
          appId,
          provider,
          mcpUrl: provider.mcpUrl,
        });

        for (const tool of tools) {
          const name = `${appId}_${tool.name}`;
          if (isDefined(toolNames) && !toolNames.has(name)) {
            continue;
          }

          const entry: ToolIndexEntry = {
            name,
            label: toToolLabel(tool.name),
            description: tool.description ?? '',
            category: ToolCategory.MCP,
            executionRef: {
              kind: 'static',
              toolId: `${CONNECTOR_TOOL_ID_PREFIX}${appId}:${tool.name}`,
            },
            isOpenWorld: true,
          };

          descriptors.push(
            includeSchemas
              ? { ...entry, inputSchema: tool.inputSchema as any }
              : entry,
          );
        }
      } catch {
        // ignore unreachable remote servers
      }
    }

    return descriptors;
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

    if (!isDefined(userId)) {
      return [];
    }

    // Skip the account lookup when the caller only asks for non-Notion tools.
    if (
      isDefined(toolNames) &&
      ![...toolNames].some((name) => name.startsWith('notion_'))
    ) {
      return [];
    }

    try {
      const account = await this.connectorAccountService.findForUser({
        workspaceId: context.workspaceId,
        userId,
        appId: NOTION_CONNECTOR,
      });

      // No Notion connection for this user: expose zero Notion tools.
      if (!isDefined(account)) {
        return [];
      }

      return this.notionApiService
        .getToolDefinitions()
        .filter(
          (definition) =>
            !isDefined(toolNames) || toolNames.has(definition.name),
        )
        .map((definition) =>
          this.buildConnectorDescriptor({
            definition,
            includeSchemas,
            connector: NOTION_CONNECTOR,
          }),
        );
    } catch {
      return [];
    }
  }

  private getRestToolDefinitions(
    connectedAppIds?: Set<string>,
  ): ConnectorToolDefinition[] {
    // Only expose REST connector tools for which the user has a connected
    // account. When no connected set is known, expose nothing to avoid
    // runtime errors on missing tokens.
    const allowed = (appId: string) =>
      isDefined(connectedAppIds) && connectedAppIds.has(appId);

    return [
      ...(allowed('gmail') ? this.gmailApiService.getToolDefinitions() : []),
      ...(allowed('google-calendar')
        ? this.googleCalendarApiService.getToolDefinitions()
        : []),
      ...(allowed('gdrive') ? this.googleDriveApiService.getToolDefinitions() : []),
      ...(allowed('google-docs') ? this.googleDocsApiService.getToolDefinitions() : []),
      ...(allowed('google-sheets')
        ? this.googleSheetsApiService.getToolDefinitions()
        : []),
      ...(allowed('google-contacts')
        ? this.googleContactsApiService.getToolDefinitions()
        : []),
      ...(allowed('google-admin') ? this.googleAdminApiService.getToolDefinitions() : []),
      ...(allowed('google-analytics')
        ? this.googleAnalyticsApiService.getToolDefinitions()
        : []),
      ...(allowed('google-apps-script')
        ? this.googleAppsScriptApiService.getToolDefinitions()
        : []),
      ...(allowed('google-business-profile')
        ? this.googleBusinessProfileApiService.getToolDefinitions()
        : []),
      ...(allowed('google-chat') ? this.googleChatApiService.getToolDefinitions() : []),
      ...(allowed('google-forms') ? this.googleFormsApiService.getToolDefinitions() : []),
      ...(allowed('google-meet') ? this.googleMeetApiService.getToolDefinitions() : []),
      ...(allowed('google-slides') ? this.googleSlidesApiService.getToolDefinitions() : []),
      ...(allowed('canva') ? this.canvaApiService.getToolDefinitions() : []),
      ...(allowed('vercel') ? this.vercelApiService.getToolDefinitions() : []),
      ...(allowed('cursor') ? this.cursorApiService.getToolDefinitions() : []),
      ...(allowed('supabase')
        ? this.supabaseApiService.getToolDefinitions()
        : []),
      ...(allowed('linear') ? this.linearApiService.getToolDefinitions() : []),
    ];
  }

  private async resolveConnectedAppIds(
    context: ToolContext,
  ): Promise<Set<string>> {
    const userId = resolveConnectorUserId(context);
    const result = new Set<string>();
    if (!isDefined(userId)) {
      return result;
    }
    try {
      const accounts = await this.connectorAccountService.listForUser({
        workspaceId: context.workspaceId,
        userId,
      });
      for (const account of accounts) {
        result.add(account.appId);
      }
    } catch {
      // ignore
    }
    return result;
  }
}
