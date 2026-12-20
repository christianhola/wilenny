export type InstalledCatalogSkill = {
  catalogItemId: string;
  slug: string;
  name: string;
  description: string | null;
  content: string;
  sourceRepo: string | null;
  sourcePath: string | null;
  commitSha: string | null;
  installCommand: string | null;
};
