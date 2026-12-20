import { type InstalledCatalogSkill } from 'src/engine/metadata-modules/ai/ai-chat/types/installed-catalog-skill.type';

const MAX_SKILL_CHARS = 24000;
const MAX_TOTAL_CHARS = 90000;

export const buildInstalledCatalogSkillsSection = (
  installedCatalogSkills: InstalledCatalogSkill[],
): string => {
  if (!installedCatalogSkills || installedCatalogSkills.length === 0) {
    return '';
  }

  let remainingBudget = MAX_TOTAL_CHARS;

  const renderedSkills = installedCatalogSkills.map((skill) => {
    const description = skill.description?.trim() || 'Sin descripción.';
    const source = skill.sourceRepo
      ? `\n- Fuente: ${skill.sourceRepo}${skill.sourcePath ? `/${skill.sourcePath}` : ''}`
      : '';
    const rawContent = (skill.content ?? '').trim();

    if (!rawContent || remainingBudget <= 0) {
      return `### ${skill.name}\n- Slug: \`${skill.slug}\`\n- Descripción: ${description}${source}\n- Contenido: no incluido por el límite de contexto. Usa la herramienta \`find_skills\` para consultar esta skill en el catálogo de Wilenny.`;
    }

    const content =
      rawContent.length > MAX_SKILL_CHARS
        ? `${rawContent.slice(0, MAX_SKILL_CHARS)}\n\n[Contenido recortado por longitud; el resto está en el catálogo de Wilenny.]`
        : rawContent;

    remainingBudget -= content.length;

    return `### ${skill.name}\n- Slug: \`${skill.slug}\`\n- Descripción: ${description}${source}\n\n${content}`;
  });

  return `
## Installed Catalog Skills

The user installed the following skills from the Wilenny catalog. They are already loaded in your context: use them directly whenever the task matches their description and follow their instructions. Do not call \`load_skills\` for these skills. If the user asks to search, compare, choose or install other skills, always follow the find-skills skill and use the \`find_skills\` tool.

${renderedSkills.join('\n\n---\n\n')}`;
};
