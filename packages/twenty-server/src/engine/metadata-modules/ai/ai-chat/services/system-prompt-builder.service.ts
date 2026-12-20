import { Injectable, Optional } from '@nestjs/common';

import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { FeatureFlagKey } from 'twenty-shared/types';

import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { GENERIC_RECORD_TOOL_NAMES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-names.constant';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AI_CHAT_INSTRUCTION_SECTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-instruction-sections.constant';
import { AI_CHAT_EXCLUDED_TOOL_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-excluded-tool-names.constant';
import { AI_CHAT_TOOL_NAMES_TO_PRELOAD } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-tool-names-to-preload.constant';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { CONNECTOR_APP_TOOL_PREFIXES } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-toolset.service';
import { buildSystemPromptSections } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-system-prompt-sections.util';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';
import { type InstalledCatalogSkill } from 'src/engine/metadata-modules/ai/ai-chat/types/installed-catalog-skill.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { CatalogService } from 'src/modules/catalog/services/catalog.service';

type SystemPromptPreview = {
  sections: (SystemPromptSection & { estimatedTokenCount: number })[];
  estimatedTokenCount: number;
};

// ~4 characters per token for mixed English/code content
const estimateTokenCount = (text: string): number => Math.ceil(text.length / 4);

@Injectable()
export class SystemPromptBuilderService {
  constructor(
    private readonly toolRegistry: ToolRegistryService,
    private readonly skillService: SkillService,
    private readonly agentActorContextService: AgentActorContextService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceSchemaCardService: WorkspaceSchemaCardService,
    @Optional()
    private readonly mcpConnectorAccountService?: McpConnectorAccountService,
    @Optional()
    private readonly catalogService?: CatalogService,
  ) {}

  async buildPreview({
    workspaceId,
    userWorkspaceId,
    workspaceInstructions,
    assistantProfile,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    workspaceInstructions?: string;
    assistantProfile: Pick<AiChatAssistantProfile, 'displayName'>;
  }): Promise<SystemPromptPreview> {
    const { userId, userContext } =
      await this.agentActorContextService.buildUserAndAgentActorContext(
        userWorkspaceId,
        workspaceId,
      );

    const [toolCatalog, skillCatalog, isAiChatInboxEnabled] = await Promise.all(
      [
        this.toolRegistry.getCatalog({
          workspaceId,
          authContext: getWorkspaceAuthContext(),
          userId,
          userWorkspaceId,
          excludedToolNames: AI_CHAT_EXCLUDED_TOOL_NAMES,
        }),
        this.skillService.findAllFlatSkills(workspaceId),
        this.featureFlagService.isFeatureEnabled(
          FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
          workspaceId,
        ),
      ],
    );

    // Resolve connected connectors for this user so the prompt can mention them.
    let connectedConnectorAppIds: string[] = [];
    if (this.mcpConnectorAccountService && userId) {
      try {
        const accounts = await this.mcpConnectorAccountService.listForUser({
          workspaceId,
          userId,
        });
        connectedConnectorAppIds = accounts.map((account) => account.appId);
      } catch {
        connectedConnectorAppIds = [];
      }
    }

    const connectedConnectorToolNames = toolCatalog
      .map((entry) => entry.name)
      .filter((name) =>
        connectedConnectorAppIds.some((appId) => {
          const prefixes = CONNECTOR_APP_TOOL_PREFIXES[appId];
          return isDefined(prefixes) && prefixes.some((p) => name.startsWith(p));
        }),
      );

    const workspaceSchema =
      await this.workspaceSchemaCardService.findQueryableObjects({
        workspaceId,
        authContext: getWorkspaceAuthContext(),
        toolCatalog,
      });

    const instructionSections = [
      ...AI_CHAT_INSTRUCTION_SECTIONS,
      ...(connectedConnectorAppIds.length > 0
        ? [
            {
              title: 'Connected Connectors',
              content: `The user has these connectors connected: ${connectedConnectorAppIds.join(', ')}. Their tools are pre-loaded and ready to use directly.`,
            },
          ]
        : []),
    ];

    let installedCatalogSkills: InstalledCatalogSkill[] = [];
    if (this.catalogService && userId) {
      try {
        installedCatalogSkills =
          await this.catalogService.findInstalledSkillsForUser(
            workspaceId,
            userId,
          );
      } catch {
        installedCatalogSkills = [];
      }
    }

    const { sharedSections, conversationSections } = buildSystemPromptSections({
      assistantDisplayName: isAiChatInboxEnabled
        ? assistantProfile.displayName
        : undefined,
      instructionSections,
      toolCatalog,
      skillCatalog,
      installedCatalogSkills,
      preloadedTools: [
        ...GENERIC_RECORD_TOOL_NAMES,
        ...AI_CHAT_TOOL_NAMES_TO_PRELOAD.filter((toolName) =>
          toolCatalog.some(({ name }) => name === toolName),
        ),
        ...connectedConnectorToolNames,
      ],
      workspaceInstructions,
      workspaceSchema,
      userContext,
      userWorkspaceId,
    });

    const sections = [...sharedSections, ...conversationSections].map(
      (section) => ({
        ...section,
        estimatedTokenCount: estimateTokenCount(section.content),
      }),
    );

    return {
      sections,
      estimatedTokenCount: sections.reduce(
        (sum, section) => sum + section.estimatedTokenCount,
        0,
      ),
    };
  }
}
