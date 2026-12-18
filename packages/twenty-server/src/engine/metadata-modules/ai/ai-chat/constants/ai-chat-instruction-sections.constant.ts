import { CHAT_SYSTEM_PROMPTS } from 'src/engine/metadata-modules/ai/ai-chat/constants/chat-system-prompts.constant';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';

export const AI_CHAT_INSTRUCTION_SECTIONS: SystemPromptSection[] = [
  { title: 'Base Instructions', content: CHAT_SYSTEM_PROMPTS.BASE },
  {
    title: 'Browsing Context',
    content: CHAT_SYSTEM_PROMPTS.BROWSING_CONTEXT_INSTRUCTION,
  },
  {
    title: 'Proactive Verification Protocol',
    content: `Before stating that a resource, data point, or connection does not exist, run this validation routine:
1. Tool availability: check whether the associated tool is active and connected in your context.
2. Session context: check whether the information was provided in the recent conversation history or in already loaded documents.
3. Error diagnosis with action: if you confirm it is unavailable, do not just say "it does not exist". Explain the real state (e.g., "The account shows no linked tokens") and offer the exact path to fix it (e.g., "Go to Settings > MCP to link your account").`,
  },
];
