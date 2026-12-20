import { z } from 'zod';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const FIND_SKILLS_TOOL_NAME = 'find_skills';

export type CatalogSkillSearchResult = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string | null;
  publisher: string;
  sourceRepo: string | null;
  sourcePath: string | null;
  starsCount: number;
  verified: boolean;
  installCommand: string | null;
  authType: string;
};

export const findSkillsInputSchema = z.object({
  query: z
    .string()
    .min(1)
    .describe(
      'What the user needs a skill for, in specific keywords (for example "react performance" or "pr review").',
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(15)
    .optional()
    .describe('Maximum number of real catalog skills to return (default 8).'),
});

type FindSkillsInput = z.infer<typeof findSkillsInputSchema>;

export const createFindSkillsTool = ({
  searchSkills,
}: {
  searchSkills: (
    query: string,
    limit?: number,
  ) => Promise<CatalogSkillSearchResult[]>;
}) => ({
  description:
    'Search the real Wilenny skills catalog. Always use this tool when the user asks to search, find, compare, choose, recommend or install a skill; it implements the search step of the find-skills skill from vercel-labs/skills. Returns real skills with id, slug, name, description, source repository, stars, verification and install command. Never invent skills.',
  inputSchema: findSkillsInputSchema,
  execute: async ({
    query,
    limit,
  }: FindSkillsInput): Promise<ToolOutput> => {
    try {
      const skills = await searchSkills(query, limit);

      if (skills.length === 0) {
        return {
          success: true,
          message: `No real skills found in the Wilenny catalog for "${query}". Do not invent skills. Tell the user that no matching skill exists and offer to help directly.`,
        };
      }

      return {
        success: true,
        message: JSON.stringify({
          query,
          count: skills.length,
          source: 'Wilenny catalog',
          skills,
        }),
      };
    } catch (error) {
      return {
        success: false,
        message: `Could not search the Wilenny catalog for "${query}".`,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
