import {
  FIND_SKILLS_SKILL_MARKDOWN,
  FIND_SKILLS_SOURCE,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/find-skills-instruction.constant';

export const FIND_SKILLS_TOOL_NAME = 'find_skills';

export const buildFindSkillsSection = (): string => `
## Skill Discovery: find-skills (always apply)

When the user asks to search, find, compare, choose, recommend or install a skill, ALWAYS follow the find-skills skill from ${FIND_SKILLS_SOURCE}, included below. Inside Wilenny, run its search step with the \`${FIND_SKILLS_TOOL_NAME}\` tool, which searches the real Wilenny catalog. Do not run the \`npx skills find\` CLI command when the tool is available. Only present skills returned by the tool: never invent names, sources, install counts or install commands. Present the skill name, what it does, its source, stars and install command, and offer to install it with the app's add action.

${FIND_SKILLS_SKILL_MARKDOWN}`;
