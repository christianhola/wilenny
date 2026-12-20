import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';

import { CatalogCategoryEntity } from 'src/modules/catalog/entities/catalog-category.entity';
import { CatalogItemEntity } from 'src/modules/catalog/entities/catalog-item.entity';
import { CatalogItemToolEntity } from 'src/modules/catalog/entities/catalog-item-tool.entity';
import { TrustedSourceEntity } from 'src/modules/catalog/entities/trusted-source.entity';
import { UserInstalledItemEntity } from 'src/modules/catalog/entities/user-installed-item.entity';
import { UserSkillPreferenceEntity } from 'src/modules/catalog/entities/user-skill-preference.entity';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import {
  buildMcpConnectorRedirectUri,
  resolveMcpConnectorReturnTo,
} from 'src/modules/mcp-connectors/utils/mcp-connector-redirect.util';

const OFFICIAL_REPOS = [
  { owner: 'anthropics', repo: 'skills', provider: 'Anthropic', verified: true },
  { owner: 'anthropics', repo: 'claude-plugins-official', provider: 'Anthropic', verified: true },
  { owner: 'anthropics', repo: 'knowledge-work-plugins', provider: 'Anthropic', verified: true },
  { owner: 'vercel-labs', repo: 'agent-skills', provider: 'Vercel', verified: true },
  { owner: 'vercel-labs', repo: 'skills', provider: 'Vercel', verified: true },
  { owner: 'google', repo: 'skills', provider: 'Google', verified: true },
  { owner: 'openai', repo: 'skills', provider: 'OpenAI', verified: true },
];

const CATEGORIES = [
  'Ingeniería',
  'Archivos y documentos',
  'Código',
  'API',
  'Tickets y tareas',
  'Marketing',
  'Bases de datos',
  'Servidores y nube',
  'Diseño y multimedia',
  'Sitios web',
  'Contactos y clientes potenciales',
  'Automatización y flujos de trabajo',
  'Finanzas',
  'Registros y errores',
  'Modelos y agentes de IA',
  'Documentos de referencia',
  'Correo electrónico y mensajes',
  'Ventas',
  'Servicios financieros',
];

type ConnectorSeed = {
  appId: string;
  name: string;
  description: string;
  category: string;
  publisherName: string;
  publisherDomain: string;
  logoFile: string | null;
};

// Only connectors with a real per-user connector on the server are shown.
// Keep this list in sync with MCP_CONNECTOR_PROVIDERS.
const CONNECTOR_SEEDS: ConnectorSeed[] = [
  { appId: 'notion', name: 'Notion', description: 'Lee y escribe páginas, busca en tu espacio y crea registros. Cada acción pasa por los permisos de tu cuenta.', category: 'Archivos y documentos', publisherName: 'Notion', publisherDomain: 'notion.so', logoFile: 'notion-icon.svg' },
  { appId: 'gdrive', name: 'Google Drive', description: 'Busca y lee archivos de tu Drive. Cada acción pasa por los permisos de tu cuenta.', category: 'Archivos y documentos', publisherName: 'Google', publisherDomain: 'drive.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-docs', name: 'Google Docs', description: 'Lee documentos de Google Docs desde el agente.', category: 'Archivos y documentos', publisherName: 'Google', publisherDomain: 'docs.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-sheets', name: 'Google Sheets', description: 'Lee hojas de cálculo de Google Sheets.', category: 'Archivos y documentos', publisherName: 'Google', publisherDomain: 'sheets.google.com', logoFile: 'google-drive.svg' },
  { appId: 'gmail', name: 'Gmail', description: 'Lee, busca y redacta correos con Gmail.', category: 'Correo electrónico y mensajes', publisherName: 'Google', publisherDomain: 'mail.google.com', logoFile: 'google-gmail.svg' },
  { appId: 'google-calendar', name: 'Google Calendar', description: 'Consulta y crea eventos en tu calendario de Google.', category: 'Tickets y tareas', publisherName: 'Google', publisherDomain: 'calendar.google.com', logoFile: 'google-calendar.svg' },
  { appId: 'google-contacts', name: 'Google Contacts', description: 'Busca y lee tus contactos de Google.', category: 'Contactos y clientes potenciales', publisherName: 'Google', publisherDomain: 'contacts.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-analytics', name: 'Google Analytics', description: 'Consulta métricas y reportes de Google Analytics.', category: 'Marketing', publisherName: 'Google', publisherDomain: 'analytics.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-meet', name: 'Google Meet', description: 'Crea y consulta espacios de reunión de Google Meet.', category: 'Tickets y tareas', publisherName: 'Google', publisherDomain: 'meet.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-chat', name: 'Google Chat', description: 'Lee espacios y mensajes de Google Chat.', category: 'Correo electrónico y mensajes', publisherName: 'Google', publisherDomain: 'chat.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-forms', name: 'Google Forms', description: 'Lee formularios y respuestas de Google Forms.', category: 'Tickets y tareas', publisherName: 'Google', publisherDomain: 'docs.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-business-profile', name: 'Google Business Profile', description: 'Consulta la ficha de tu negocio en Google.', category: 'Marketing', publisherName: 'Google', publisherDomain: 'business.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-apps-script', name: 'Google Apps Script', description: 'Consulta proyectos de Apps Script.', category: 'Automatización y flujos de trabajo', publisherName: 'Google', publisherDomain: 'script.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-admin', name: 'Google Admin', description: 'Lee usuarios y grupos del directorio de Google Workspace.', category: 'Servidores y nube', publisherName: 'Google', publisherDomain: 'admin.google.com', logoFile: 'google-drive.svg' },
  { appId: 'google-slides', name: 'Google Slides', description: 'Lee presentaciones de Google Slides.', category: 'Diseño y multimedia', publisherName: 'Google', publisherDomain: 'slides.google.com', logoFile: 'google-drive.svg' },
  { appId: 'canva', name: 'Canva', description: 'Lee tus diseños de Canva desde el agente.', category: 'Diseño y multimedia', publisherName: 'Canva', publisherDomain: 'canva.com', logoFile: null },
  { appId: 'vercel', name: 'Vercel', description: 'Consulta proyectos, deploys y logs de Vercel.', category: 'Servidores y nube', publisherName: 'Vercel', publisherDomain: 'vercel.com', logoFile: 'vercel-icon.svg' },
  { appId: 'cursor', name: 'Cursor', description: 'Consulta y controla tus agentes de Cursor.', category: 'Código', publisherName: 'Cursor', publisherDomain: 'cursor.com', logoFile: 'cursor-icon.svg' },
  { appId: 'supabase', name: 'Supabase', description: 'Consulta esquemas, SQL y migraciones de Supabase.', category: 'Bases de datos', publisherName: 'Supabase', publisherDomain: 'supabase.com', logoFile: 'supabase-icon.svg' },
  { appId: 'linear', name: 'Linear', description: 'Crea, clasifica y mueve incidencias de Linear.', category: 'Tickets y tareas', publisherName: 'Linear', publisherDomain: 'linear.app', logoFile: 'linear-icon.svg' },
  { appId: 'figma', name: 'Figma', description: 'Lee archivos y comentarios de Figma.', category: 'Diseño y multimedia', publisherName: 'Figma', publisherDomain: 'figma.com', logoFile: 'figma.svg' },
  { appId: 'slack', name: 'Slack', description: 'Manda mensajes y busca hilos en Slack.', category: 'Correo electrónico y mensajes', publisherName: 'Slack', publisherDomain: 'slack.com', logoFile: 'slack-icon.svg' },
  { appId: 'twitter', name: 'X (Twitter)', description: 'Lee tu timeline y publica en X.', category: 'Marketing', publisherName: 'X Corp.', publisherDomain: 'x.com', logoFile: 'x-icon.svg' },
];

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const isAllowedIconExtension = (value: string): boolean =>
  /\.(png|svg|webp)(\?.*)?$/i.test(value);

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);
  private tablesEnsurePromise: Promise<void> | null = null;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(TrustedSourceEntity)
    private readonly trustedSourceRepository: Repository<TrustedSourceEntity>,
    @InjectRepository(CatalogCategoryEntity)
    private readonly categoryRepository: Repository<CatalogCategoryEntity>,
    @InjectRepository(CatalogItemEntity)
    private readonly itemRepository: Repository<CatalogItemEntity>,
    @InjectRepository(UserInstalledItemEntity)
    private readonly installedRepository: Repository<UserInstalledItemEntity>,
    @InjectRepository(UserSkillPreferenceEntity)
    private readonly preferenceRepository: Repository<UserSkillPreferenceEntity>,
    @InjectRepository(CatalogItemToolEntity)
    private readonly toolRepository: Repository<CatalogItemToolEntity>,
    private readonly tokenEncryptionService: ConnectedAccountTokenEncryptionService,
    private readonly connectorAccountService: McpConnectorAccountService,
    private readonly connectorOAuthService: McpConnectorOAuthService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  // Catalog tables live in the core schema and are not created by the shared
  // instance commands on every environment. Create them lazily on first use,
  // the same way the connector account table does, so a fresh database never
  // fails with "relation core.catalogItem does not exist".
  private async ensureTablesExist(): Promise<void> {
    if (this.tablesEnsurePromise) {
      return this.tablesEnsurePromise;
    }

    this.tablesEnsurePromise = (async () => {
      try {
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."catalogCategory" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "slug" character varying NOT NULL,
            "name" character varying NOT NULL,
            "iconName" character varying,
            "sortOrder" integer NOT NULL DEFAULT 0,
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_catalogCategory" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_catalogCategory_slug" UNIQUE ("slug")
          )`,
        );
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."trustedSource" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "slug" character varying NOT NULL,
            "providerName" character varying NOT NULL,
            "githubOwner" character varying NOT NULL,
            "officialDomain" character varying,
            "logoUrl" character varying,
            "defaultVerified" boolean NOT NULL DEFAULT false,
            "enabled" boolean NOT NULL DEFAULT true,
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_trustedSource" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_trustedSource_slug" UNIQUE ("slug")
          )`,
        );
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."catalogItem" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "slug" character varying NOT NULL,
            "name" character varying NOT NULL,
            "description" text,
            "type" character varying NOT NULL DEFAULT 'skill',
            "category" character varying,
            "publisherName" character varying NOT NULL DEFAULT 'Comunidad',
            "publisherDomain" character varying,
            "iconUrl" character varying,
            "sourceRepo" character varying,
            "sourcePath" character varying,
            "sourceRef" character varying,
            "commitSha" character varying,
            "manifestJson" jsonb,
            "verified" boolean NOT NULL DEFAULT false,
            "verificationMethod" character varying NOT NULL DEFAULT 'none',
            "verifiedAt" TIMESTAMP WITH TIME ZONE,
            "status" character varying NOT NULL DEFAULT 'active',
            "trendingScore" double precision NOT NULL DEFAULT 0,
            "installCount" integer NOT NULL DEFAULT 0,
            "authType" character varying NOT NULL DEFAULT 'none',
            "installCommand" character varying,
            "rawMarkdown" text,
            "starsCount" integer NOT NULL DEFAULT 0,
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_catalogItem" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_catalogItem_slug" UNIQUE ("slug")
          )`,
        );
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."catalogItemTool" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "catalogItemId" uuid NOT NULL,
            "toolName" text NOT NULL,
            CONSTRAINT "PK_catalogItemTool" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_catalogItemTool_item_tool" UNIQUE ("catalogItemId", "toolName"),
            CONSTRAINT "FK_catalogItemTool_item" FOREIGN KEY ("catalogItemId") REFERENCES "core"."catalogItem"("id") ON DELETE CASCADE ON UPDATE NO ACTION
          )`,
        );
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."userInstalledItem" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "workspaceId" uuid NOT NULL,
            "userId" uuid NOT NULL,
            "catalogItemId" uuid NOT NULL,
            "installed" boolean NOT NULL DEFAULT true,
            "enabled" boolean NOT NULL DEFAULT true,
            "authType" character varying NOT NULL DEFAULT 'none',
            "connectionStatus" character varying NOT NULL DEFAULT 'not_required',
            "encryptedApiKey" text,
            "lastError" text,
            "installedCommitSha" character varying,
            "installedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_userInstalledItem" PRIMARY KEY ("id")
          )`,
        );
        await this.dataSource.query(
          'CREATE UNIQUE INDEX IF NOT EXISTS "IDX_userInstalledItem_workspace_user_item" ON "core"."userInstalledItem" ("workspaceId", "userId", "catalogItemId")',
        );
        await this.dataSource.query(
          `CREATE TABLE IF NOT EXISTS "core"."userSkillPreference" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "workspaceId" uuid NOT NULL,
            "userId" uuid NOT NULL,
            "connectorSuggestions" boolean NOT NULL DEFAULT true,
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_userSkillPreference" PRIMARY KEY ("id")
          )`,
        );
        await this.dataSource.query(
          'CREATE UNIQUE INDEX IF NOT EXISTS "IDX_userSkillPreference_workspace_user" ON "core"."userSkillPreference" ("workspaceId", "userId")',
        );
        await this.dataSource.query(
          'CREATE INDEX IF NOT EXISTS "IDX_catalogItem_type_category" ON "core"."catalogItem" ("type", "category")',
        );
      } catch (error) {
        this.tablesEnsurePromise = null;
        throw error;
      }
    })();

    return this.tablesEnsurePromise;
  }

  private githubToken(): string | undefined {
    return process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  }

  private async githubFetch(path: string): Promise<any> {
    const token = this.githubToken();
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'wilenny-catalog',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`https://api.github.com${path}`, { headers });
    if (!response.ok) {
      throw new Error(`GitHub ${response.status} ${path}`);
    }
    return response.json();
  }

  private async seedCategories(): Promise<void> {
    for (let index = 0; index < CATEGORIES.length; index += 1) {
      const name = CATEGORIES[index];
      const slug = slugify(name);
      const existing = await this.categoryRepository.findOne({ where: { slug } });
      if (!existing) {
        await this.categoryRepository.save(
          this.categoryRepository.create({ slug, name, sortOrder: index }),
        );
      } else if (existing.name !== name || existing.sortOrder !== index) {
        existing.name = name;
        existing.sortOrder = index;
        await this.categoryRepository.save(existing);
      }
    }
  }

  private async seedTrustedSources(): Promise<void> {
    for (const repo of OFFICIAL_REPOS) {
      const slug = `${repo.owner}-${repo.repo}`;
      const existing = await this.trustedSourceRepository.findOne({ where: { slug } });
      if (!existing) {
        await this.trustedSourceRepository.save(
          this.trustedSourceRepository.create({
            slug,
            providerName: repo.provider,
            githubOwner: repo.owner,
            defaultVerified: repo.verified,
            enabled: true,
          }),
        );
      }
    }
  }

  private async seedConnectors(): Promise<void> {
    for (const seed of CONNECTOR_SEEDS) {
      if (!getMcpConnectorProvider(seed.appId)) continue;
      const slug = `connector-${seed.appId}`;
      const existing = await this.itemRepository.findOne({ where: { slug } });
      const values: Partial<CatalogItemEntity> = {
        slug,
        name: seed.name,
        description: seed.description,
        type: 'connector',
        category: seed.category,
        publisherName: seed.publisherName,
        publisherDomain: seed.publisherDomain,
        iconUrl: seed.logoFile ? `/images/providers/${seed.logoFile}` : null,
        manifestJson: { appId: seed.appId, supported: true },
        verified: true,
        verificationMethod: 'manual_review',
        verifiedAt: existing?.verifiedAt ?? new Date(),
        status: 'active',
        authType: 'oauth',
        sourceRepo: null,
        sourcePath: null,
        starsCount: 0,
        trendingScore: existing?.trendingScore ?? 0,
      };
      if (existing) {
        const changed =
          existing.name !== seed.name ||
          existing.description !== seed.description ||
          existing.category !== seed.category ||
          existing.publisherName !== seed.publisherName ||
          existing.publisherDomain !== seed.publisherDomain ||
          existing.iconUrl !== (seed.logoFile ? `/images/providers/${seed.logoFile}` : null) ||
          existing.type !== 'connector' ||
          existing.authType !== 'oauth' ||
          !existing.verified;
        if (changed) {
          Object.assign(existing, values);
          await this.itemRepository.save(existing);
        }
      } else {
        await this.itemRepository.save(this.itemRepository.create(values as any));
      }
    }
  }

  async ensureSeeds(): Promise<void> {
    await this.ensureTablesExist();
    await this.seedCategories();
    await this.seedTrustedSources();
    await this.seedConnectors();
  }

  private parseFrontmatter(markdown: string): { name?: string; description?: string } {
    const match = markdown.match(/^---\s*\n([\s\S]*?)\n---/);
    const result: { name?: string; description?: string } = {};
    if (!match) return result;
    for (const line of match[1].split('\n')) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key === 'name') result.name = value;
      if (key === 'description') result.description = value;
    }
    return result;
  }

  private resolveIconUrl(
    owner: string,
    repo: string,
    branch: string,
    manifestIcon: unknown,
    dirPath: string,
  ): string {
    if (typeof manifestIcon === 'string' && manifestIcon.trim().length > 0) {
      const raw = manifestIcon.trim();
      if (/^https:\/\//i.test(raw) && isAllowedIconExtension(raw)) {
        return raw;
      }
      if (!/^https?:\/\//i.test(raw) && isAllowedIconExtension(raw)) {
        const base = dirPath ? `${dirPath.replace(/\/+$/, '')}/` : '';
        return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${base}${raw.replace(/^\.?\//, '')}`;
      }
    }
    return `https://github.com/${owner}.png?size=128`;
  }

  private async scanRepo(
    owner: string,
    repo: string,
    provider: string,
    verified: boolean,
  ): Promise<Partial<CatalogItemEntity>[]> {
    const results: Partial<CatalogItemEntity>[] = [];
    let branch = 'main';
    let stars = 0;
    let commitSha: string | null = null;

    try {
      const repoInfo = await this.githubFetch(`/repos/${owner}/${repo}`);
      branch = repoInfo.default_branch || 'main';
      stars = repoInfo.stargazers_count || 0;
      try {
        const commit = await this.githubFetch(`/repos/${owner}/${repo}/commits/${branch}`);
        commitSha = commit?.sha ?? null;
      } catch {
        commitSha = null;
      }
    } catch (error) {
      this.logger.warn(`sync repo ${owner}/${repo} failed: ${error}`);
      return results;
    }

    const tryDir = async (dirPath: string) => {
      let contents: any;
      try {
        contents = await this.githubFetch(
          `/repos/${owner}/${repo}/contents/${dirPath}?ref=${branch}`,
        );
      } catch {
        return;
      }
      if (!Array.isArray(contents)) return;
      const skillMd = contents.find((c: any) => c.name === 'SKILL.md');
      const pluginJson = contents.find((c: any) => c.name === 'plugin.json');
      const marketplace = contents.find((c: any) => c.name === 'marketplace.json');
      if (skillMd) {
        try {
          const file = await this.githubFetch(
            `/repos/${owner}/${repo}/contents/${skillMd.path}?ref=${branch}`,
          );
          const markdown = Buffer.from(file.content, 'base64').toString('utf8');
          const meta = this.parseFrontmatter(markdown);
          const name = meta.name || dirPath.split('/').pop() || repo;
          results.push({
            slug: slugify(`${owner}-${repo}-${name}`),
            name,
            description: meta.description || null,
            type: 'skill',
            publisherName: provider,
            publisherDomain: null,
            iconUrl: `https://github.com/${owner}.png?size=128`,
            sourceRepo: `${owner}/${repo}`,
            sourcePath: dirPath || '/',
            sourceRef: branch,
            commitSha,
            manifestJson: null,
            verified,
            verificationMethod: verified ? 'github_org' : 'none',
            verifiedAt: verified ? new Date() : null,
            status: 'active',
            trendingScore: stars,
            installCount: 0,
            authType: 'none',
            installCommand: `npx skills add ${owner}/${repo}@${name}`,
            rawMarkdown: markdown,
            starsCount: stars,
          });
        } catch {
          // ignore unreadable skill
        }
      }
      if (pluginJson) {
        try {
          const file = await this.githubFetch(
            `/repos/${owner}/${repo}/contents/${pluginJson.path}?ref=${branch}`,
          );
          const manifest = JSON.parse(
            Buffer.from(file.content, 'base64').toString('utf8'),
          );
          const name = manifest.name || dirPath.split('/').pop() || repo;
          results.push({
            slug: slugify(`${owner}-${repo}-${name}`),
            name,
            description: manifest.description || null,
            type: 'plugin',
            publisherName: provider,
            publisherDomain: null,
            iconUrl: this.resolveIconUrl(owner, repo, branch, manifest.icon, dirPath),
            sourceRepo: `${owner}/${repo}`,
            sourcePath: dirPath || '/',
            sourceRef: branch,
            commitSha,
            manifestJson: manifest,
            verified,
            verificationMethod: verified ? 'github_org' : 'none',
            verifiedAt: verified ? new Date() : null,
            status: manifest.deprecated ? 'deprecated' : manifest.retiring ? 'retiring' : 'active',
            trendingScore: stars,
            installCount: 0,
            authType: manifest.auth_type === 'api_key' || manifest.auth_type === 'oauth' ? manifest.auth_type : 'none',
            installCommand: manifest.install_command || null,
            rawMarkdown: null,
            starsCount: stars,
            category: manifest.category || null,
          });
        } catch {
          // ignore unreadable plugin manifest
        }
      }
      if (marketplace) {
        try {
          const file = await this.githubFetch(
            `/repos/${owner}/${repo}/contents/${marketplace.path}?ref=${branch}`,
          );
          const data = JSON.parse(
            Buffer.from(file.content, 'base64').toString('utf8'),
          );
          const plugins = Array.isArray(data.plugins) ? data.plugins : [];
          for (const p of plugins) {
            const name = p.name || 'plugin';
            results.push({
              slug: slugify(`${owner}-${repo}-${name}`),
              name,
              description: p.description || null,
              type: p.type === 'skill' || p.type === 'connector' ? p.type : 'plugin',
              publisherName: provider,
              publisherDomain: null,
              iconUrl: this.resolveIconUrl(owner, repo, branch, p.icon, p.source || ''),
              sourceRepo: `${owner}/${repo}`,
              sourcePath: p.source || '/',
              sourceRef: branch,
              commitSha,
              manifestJson: p,
              verified,
              verificationMethod: verified ? 'github_org' : 'none',
              verifiedAt: verified ? new Date() : null,
              status: 'active',
              trendingScore: stars,
              installCount: 0,
              authType: p.auth_type === 'api_key' || p.auth_type === 'oauth' ? p.auth_type : 'none',
              installCommand: p.install_command || null,
              rawMarkdown: null,
              starsCount: stars,
              category: p.category || null,
            });
          }
        } catch {
          // ignore unreadable marketplace
        }
      }
    };

    await tryDir('');
    for (const subdir of ['.claude-plugin', 'skills', 'plugins']) {
      let listing: any;
      try {
        listing = await this.githubFetch(
          `/repos/${owner}/${repo}/contents/${subdir}?ref=${branch}`,
        );
      } catch {
        continue;
      }
      if (!Array.isArray(listing)) continue;
      for (const entry of listing) {
        if (entry.type === 'dir') {
          await tryDir(entry.path);
        }
      }
    }
    return results;
  }

  private async upsertItem(item: Partial<CatalogItemEntity>): Promise<void> {
    if (!item.slug) return;
    const existing = await this.itemRepository.findOne({ where: { slug: item.slug } });
    if (existing) {
      existing.name = item.name || existing.name;
      existing.description = item.description ?? existing.description;
      existing.type = item.type || existing.type;
      existing.category = item.category ?? existing.category;
      existing.publisherName = item.publisherName || existing.publisherName;
      existing.publisherDomain = item.publisherDomain ?? existing.publisherDomain;
      existing.iconUrl = item.iconUrl || existing.iconUrl;
      existing.sourceRepo = item.sourceRepo || existing.sourceRepo;
      existing.sourcePath = item.sourcePath || existing.sourcePath;
      existing.sourceRef = item.sourceRef || existing.sourceRef;
      existing.commitSha = item.commitSha ?? existing.commitSha;
      existing.manifestJson = item.manifestJson ?? existing.manifestJson;
      existing.rawMarkdown = item.rawMarkdown ?? existing.rawMarkdown;
      existing.starsCount = item.starsCount ?? existing.starsCount;
      existing.trendingScore = item.trendingScore ?? existing.trendingScore;
      existing.installCommand = item.installCommand || existing.installCommand;
      existing.status = item.status || existing.status;
      if (!existing.verified && item.verified) {
        existing.verified = true;
        existing.verificationMethod = item.verificationMethod || 'github_org';
        existing.verifiedAt = item.verifiedAt || new Date();
      }
      if (item.authType && existing.authType === 'none') existing.authType = item.authType;
      await this.itemRepository.save(existing);
    } else {
      await this.itemRepository.save(this.itemRepository.create(item as any));
    }
  }

  async syncGithub(): Promise<{ synced: number; byProvider: Record<string, number> }> {
    await this.ensureSeeds();
    const byProvider: Record<string, number> = {};
    let synced = 0;
    for (const repo of OFFICIAL_REPOS) {
      const items = await this.scanRepo(
        repo.owner,
        repo.repo,
        repo.provider,
        repo.verified,
      );
      byProvider[repo.provider] = (byProvider[repo.provider] || 0) + items.length;
      for (const item of items) {
        await this.upsertItem(item);
        synced += 1;
      }
    }
    return { synced, byProvider };
  }

  async listCategories() {
    await this.ensureSeeds();
    const categories = await this.categoryRepository.find({ order: { sortOrder: 'ASC' } });
    const counts = await this.itemRepository
      .createQueryBuilder('i')
      .select('i.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('i.category')
      .getRawMany();
    const countMap: Record<string, number> = {};
    counts.forEach((c) => {
      if (c.category) countMap[c.category] = Number(c.count);
    });
    return categories.map((c) => ({ ...c, count: countMap[c.name] || countMap[c.slug] || 0 }));
  }

  async listItems(params: {
    q?: string;
    type?: string;
    category?: string;
    provider?: string;
    verifiedOnly?: boolean;
    trending?: boolean;
    page?: number;
    limit?: number;
  }) {
    await this.ensureSeeds();
    const qb = this.itemRepository.createQueryBuilder('i');
    if (params.q) {
      qb.andWhere('(i.name ILIKE :q OR i.description ILIKE :q)', { q: `%${params.q}%` });
    }
    if (params.type && params.type !== 'all') {
      qb.andWhere('i.type = :type', { type: params.type });
    }
    if (params.category) {
      qb.andWhere('i.category = :category', { category: params.category });
    }
    if (params.provider) {
      qb.andWhere('i.publisherName = :provider', { provider: params.provider });
    }
    if (params.verifiedOnly) {
      qb.andWhere('i.verified = true');
    }
    if (params.trending) {
      qb.orderBy('i.trendingScore', 'DESC');
      qb.addOrderBy('i.starsCount', 'DESC');
    } else {
      qb.orderBy('i.createdAt', 'DESC');
    }
    const page = Math.max(params.page || 1, 1);
    const limit = Math.min(Math.max(params.limit || 24, 1), 100);
    qb.skip((page - 1) * limit).take(limit);
    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  async getItem(slug: string) {
    await this.ensureSeeds();
    return this.itemRepository.findOne({ where: { slug } });
  }

  async importGithub(url: string, category?: string) {
    await this.ensureTablesExist();
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) throw new BadRequestException('Invalid GitHub URL');
    const owner = match[1];
    const repo = match[2].replace(/\.git$/, '');
    let repoInfo: any;
    try {
      repoInfo = await this.githubFetch(`/repos/${owner}/${repo}`);
    } catch {
      throw new BadRequestException('Repository not found on GitHub');
    }
    const stars = repoInfo.stargazers_count || 0;
    const items = await this.scanRepo(owner, repo, owner, false);
    if (items.length === 0) {
      items.push({
        slug: slugify(`${owner}-${repo}`),
        name: repo,
        description: repoInfo.description || null,
        type: 'skill',
        publisherName: owner,
        iconUrl: `https://github.com/${owner}.png?size=128`,
        sourceRepo: `${owner}/${repo}`,
        sourceRef: repoInfo.default_branch || 'main',
        verified: false,
        verificationMethod: 'none',
        status: 'active',
        trendingScore: stars,
        starsCount: stars,
        authType: 'none',
      });
    }
    const savedItems: CatalogItemEntity[] = [];
    for (const item of items) {
      if (category) item.category = category;
      item.verified = false;
      item.verificationMethod = 'none';
      item.verifiedAt = null;
      const existing = await this.itemRepository.findOne({ where: { slug: item.slug! } });
      if (existing) {
        Object.assign(existing, item);
        savedItems.push(await this.itemRepository.save(existing));
      } else {
        savedItems.push(await this.itemRepository.save(this.itemRepository.create(item as any)));
      }
    }
    return savedItems;
  }

  resolveConnectorAppId(item: CatalogItemEntity | null | undefined): string | undefined {
    if (!item) return undefined;
    const manifestAppId = item.manifestJson?.appId;
    if (typeof manifestAppId === 'string' && manifestAppId.length > 0) {
      return getMcpConnectorProvider(manifestAppId) ? manifestAppId : undefined;
    }
    if (item.type === 'connector' && item.slug.startsWith('connector-')) {
      const appId = item.slug.slice('connector-'.length);
      return getMcpConnectorProvider(appId) ? appId : undefined;
    }
    return undefined;
  }

  async installItem(workspaceId: string, userId: string, catalogItemId: string) {
    await this.ensureTablesExist();
    const item = await this.itemRepository.findOne({ where: { id: catalogItemId } });
    if (!item) throw new BadRequestException('Catalog item not found');
    let installed = await this.installedRepository.findOne({
      where: { workspaceId, userId, catalogItemId },
    });
    if (!installed) {
      installed = this.installedRepository.create({
        workspaceId,
        userId,
        catalogItemId,
        installed: true,
        enabled: true,
        authType: item.authType,
        connectionStatus: item.authType === 'none' ? 'not_required' : 'disconnected',
        installedCommitSha: item.commitSha,
        installedAt: new Date(),
      });
    } else {
      installed.installed = true;
      installed.enabled = true;
      installed.authType = item.authType;
      if (item.authType === 'none') installed.connectionStatus = 'not_required';
      else if (installed.connectionStatus === 'not_required') installed.connectionStatus = 'disconnected';
      installed.installedCommitSha = item.commitSha;
    }
    item.installCount = (item.installCount || 0) + 1;
    await this.itemRepository.save(item);
    return this.installedRepository.save(installed);
  }

  async uninstallItem(workspaceId: string, userId: string, idOrCatalogItemId: string) {
    await this.ensureTablesExist();
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) return { deleted: false };
    await this.installedRepository.remove(installed);
    return { deleted: true };
  }

  async patchItem(workspaceId: string, userId: string, idOrCatalogItemId: string, dto: any) {
    await this.ensureTablesExist();
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) throw new BadRequestException('Installed item not found');
    if (typeof dto.enabled === 'boolean') installed.enabled = dto.enabled;
    if (typeof dto.installed === 'boolean') installed.installed = dto.installed;
    return this.installedRepository.save(installed);
  }

  async listUserItems(workspaceId: string, userId: string) {
    await this.ensureTablesExist();
    const installed = await this.installedRepository.find({
      where: { workspaceId, userId },
      order: { installedAt: 'DESC' },
    });
    const itemIds = installed.map((i) => i.catalogItemId);
    const items = itemIds.length
      ? await this.itemRepository.findByIds(itemIds)
      : [];
    const itemMap = new Map(items.map((i) => [i.id, i]));

    let connectedAppIds = new Set<string>();
    try {
      const accounts = await this.connectorAccountService.listForUser({ workspaceId, userId });
      connectedAppIds = new Set(accounts.map((a) => a.appId));
    } catch {
      // connector table may not exist yet; keep stored status
    }

    const result = [];
    for (const installedItem of installed) {
      const item = itemMap.get(installedItem.catalogItemId) || null;
      const appId = this.resolveConnectorAppId(item);
      if (item && appId && item.authType === 'oauth') {
        const status = connectedAppIds.has(appId) ? 'connected' : 'disconnected';
        if (installedItem.connectionStatus !== status) {
          installedItem.connectionStatus = status;
          await this.installedRepository.save(installedItem);
        }
      }
      result.push({ ...installedItem, item });
    }
    return result;
  }

  async connectItem(
    workspaceId: string,
    userId: string,
    idOrCatalogItemId: string,
    method: 'oauth' | 'api_key',
    apiKey?: string,
    returnTo?: string,
  ) {
    await this.ensureTablesExist();
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) throw new BadRequestException('Installed item not found');

    const item = await this.itemRepository.findOne({ where: { id: installed.catalogItemId } });
    const appId = this.resolveConnectorAppId(item);

    if (method === 'oauth') {
      if (!appId) {
        throw new BadRequestException('OAuth is not available for this catalog item');
      }
      const provider = getMcpConnectorProvider(appId);
      if (!provider) throw new BadRequestException('Connector is not supported by the backend');
      if (!this.connectorOAuthService.isProviderConfigured(provider)) {
        throw new BadRequestException(
          `Connector ${appId} is not configured on the server: set ${provider.clientIdEnvVar} and ${provider.clientSecretEnvVar}.`,
        );
      }
      const safeReturnTo = resolveMcpConnectorReturnTo(
        this.twentyConfigService,
        returnTo,
      );
      const authorizationUrl = this.connectorOAuthService.buildAuthorizeUrl({
        provider,
        redirectUri: buildMcpConnectorRedirectUri(this.twentyConfigService),
        userId,
        workspaceId,
        returnTo: safeReturnTo,
      });
      installed.connectionStatus = 'disconnected';
      installed.lastError = null;
      await this.installedRepository.save(installed);
      return { connectionStatus: 'disconnected', authorizationUrl };
    }

    if (!apiKey || apiKey.trim().length === 0) {
      throw new BadRequestException('API key is required');
    }
    const encrypted = this.tokenEncryptionService.encrypt({
      plaintext: apiKey as any,
      workspaceId,
    });
    installed.encryptedApiKey = encrypted as any;
    installed.connectionStatus = 'connected';
    installed.lastError = null;
    const saved = await this.installedRepository.save(installed);
    return { connectionStatus: saved.connectionStatus };
  }

  async doctorItem(workspaceId: string, userId: string, idOrCatalogItemId: string) {
    await this.ensureTablesExist();
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) {
      return {
        installed: false,
        active: false,
        authType: 'none',
        connectionStatus: 'disconnected',
        mcpResponds: false,
        credentialValid: false,
        checks: [{ name: 'Installed', ok: false }],
      };
    }
    const item = await this.itemRepository.findOne({ where: { id: installed.catalogItemId } });
    const appId = this.resolveConnectorAppId(item);
    const provider = appId ? getMcpConnectorProvider(appId) : undefined;

    let connectionStatus = installed.connectionStatus;
    let credentialValid = installed.authType === 'none';
    let mcpResponds = false;
    let accountConnected = false;

    if (appId) {
      try {
        const account = await this.connectorAccountService.findForUser({
          workspaceId,
          userId,
          appId,
        });
        accountConnected = !!account;
      } catch {
        accountConnected = false;
      }
      connectionStatus = accountConnected ? 'connected' : 'disconnected';
      credentialValid = accountConnected;
      mcpResponds = !!provider && accountConnected;
      if (installed.connectionStatus !== connectionStatus) {
        installed.connectionStatus = connectionStatus;
        await this.installedRepository.save(installed);
      }
    } else if (installed.authType === 'api_key') {
      credentialValid = !!installed.encryptedApiKey;
      connectionStatus = credentialValid ? 'connected' : 'disconnected';
      mcpResponds = false;
    }

    return {
      installed: installed.installed,
      active: installed.enabled,
      authType: installed.authType,
      connectionStatus,
      mcpResponds,
      credentialValid,
      itemName: item?.name,
      appId: appId ?? null,
      providerConfigured: provider
        ? this.connectorOAuthService.isProviderConfigured(provider)
        : null,
      checks: [
        { name: 'Installed', ok: installed.installed },
        { name: 'Active', ok: installed.enabled },
        { name: 'Auth type', ok: true, detail: installed.authType },
        { name: 'Connection', ok: connectionStatus === 'connected' || connectionStatus === 'not_required', detail: connectionStatus },
        { name: 'Credentials', ok: credentialValid },
        { name: 'MCP responds', ok: mcpResponds },
      ],
    };
  }

  async findCatalogItemByToolName(toolName: string) {
    await this.ensureTablesExist();
    const tool = await this.toolRepository.findOne({ where: { toolName }, relations: ['catalogItem'] });
    return tool?.catalogItem ?? null;
  }

  async getUserInstalledItemForCatalogItem(workspaceId: string, userId: string, catalogItemId: string) {
    await this.ensureTablesExist();
    return this.installedRepository.findOne({ where: { workspaceId, userId, catalogItemId } });
  }

  private pendingCalls = new Map<string, { toolName: string; args: any }>();
  savePendingToolCall(key: string, toolName: string, args: any) {
    this.pendingCalls.set(key, { toolName, args });
  }
  getPendingToolCall(key: string) {
    return this.pendingCalls.get(key);
  }
  clearPendingToolCall(key: string) {
    this.pendingCalls.delete(key);
  }

  async getPreferences(workspaceId: string, userId: string) {
    await this.ensureTablesExist();
    let pref = await this.preferenceRepository.findOne({ where: { workspaceId, userId } });
    if (!pref) {
      pref = this.preferenceRepository.create({
        workspaceId,
        userId,
        connectorSuggestions: true,
      });
      pref = await this.preferenceRepository.save(pref);
    }
    return pref;
  }

  async setPreferences(workspaceId: string, userId: string, connectorSuggestions: boolean) {
    await this.ensureTablesExist();
    let pref = await this.preferenceRepository.findOne({ where: { workspaceId, userId } });
    if (!pref) {
      pref = this.preferenceRepository.create({ workspaceId, userId, connectorSuggestions });
    } else {
      pref.connectorSuggestions = connectorSuggestions;
    }
    return this.preferenceRepository.save(pref);
  }
}
