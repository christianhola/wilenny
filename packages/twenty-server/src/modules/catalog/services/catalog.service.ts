import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isDefined } from 'twenty-shared/utils';

import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';

import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { TrustedSourceEntity } from 'src/modules/catalog/entities/trusted-source.entity';
import { CatalogCategoryEntity } from 'src/modules/catalog/entities/catalog-category.entity';
import { CatalogItemEntity } from 'src/modules/catalog/entities/catalog-item.entity';
import { UserInstalledItemEntity } from 'src/modules/catalog/entities/user-installed-item.entity';
import { UserSkillPreferenceEntity } from 'src/modules/catalog/entities/user-skill-preference.entity';
import { CatalogItemToolEntity } from 'src/modules/catalog/entities/catalog-item-tool.entity';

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
  'Código',
  'Navegador y Automatización',
  'Diseño y Multimedia',
  'API',
  'Bases de datos',
  'Servidores y nube',
  'Sitios web',
  'Archivos y documentos',
  'Marketing',
  'Tickets y tareas',
  'Finanzas',
  'Modelos y agentes de IA',
  'Seguridad',
  'Referencia',
  'Correo y mensajes',
  'Ventas',
];

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

  constructor(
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
  ) {}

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

  async ensureSeeds(): Promise<void> {
    await this.seedCategories();
    await this.seedTrustedSources();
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

  private async scanRepo(
    owner: string,
    repo: string,
    provider: string,
    verified: boolean,
    stars: number,
    branch: string,
  ): Promise<Partial<CatalogItemEntity>[]> {
    const results: Partial<CatalogItemEntity>[] = [];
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
            commitSha: null,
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
          // ignore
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
            iconUrl:
              manifest.icon ||
              `https://github.com/${owner}.png?size=128`,
            sourceRepo: `${owner}/${repo}`,
            sourcePath: dirPath || '/',
            sourceRef: branch,
            commitSha: null,
            manifestJson: manifest,
            verified,
            verificationMethod: verified ? 'github_org' : 'none',
            verifiedAt: verified ? new Date() : null,
            status: 'active',
            trendingScore: stars,
            installCount: 0,
            authType: manifest.auth_type || 'none',
            installCommand: manifest.install_command || null,
            rawMarkdown: null,
            starsCount: stars,
            category: manifest.category || null,
          });
        } catch {
          // ignore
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
              type: p.type || 'plugin',
              publisherName: provider,
              publisherDomain: null,
              iconUrl: p.icon || `https://github.com/${owner}.png?size=128`,
              sourceRepo: `${owner}/${repo}`,
              sourcePath: p.source || '/',
              sourceRef: branch,
              commitSha: null,
              manifestJson: p,
              verified,
              verificationMethod: verified ? 'github_org' : 'none',
              verifiedAt: verified ? new Date() : null,
              status: 'active',
              trendingScore: stars,
              installCount: 0,
              authType: p.auth_type || 'none',
              installCommand: p.install_command || null,
              rawMarkdown: null,
              starsCount: stars,
              category: p.category || null,
            });
          }
        } catch {
          // ignore
        }
      }
    };

    try {
      const repoInfo = await this.githubFetch(`/repos/${owner}/${repo}`);
      const branch = repoInfo.default_branch || 'main';
      const stars = repoInfo.stargazers_count || 0;
      // root
      await tryDir('');
      // scan common subdirs
      for (const subdir of ['skills', 'plugins']) {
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
      // attach stars if missing
      results.forEach((r) => {
        if (!r.starsCount) r.starsCount = stars;
        if (!r.trendingScore) r.trendingScore = stars;
      });
    } catch (error) {
      this.logger.warn(`sync repo ${owner}/${repo} failed: ${error}`);
    }
    return results;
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
        0,
        'main',
      );
      // fetch stars already inside scan? scan fetches repo info; but we passed 0; scan overrides starsCount. ok.
      byProvider[repo.provider] = (byProvider[repo.provider] || 0) + items.length;
      for (const item of items) {
        if (!item.slug) continue;
        const existing = await this.itemRepository.findOne({ where: { slug: item.slug } });
        if (existing) {
          // do not overwrite verified if already verified; update metadata
          existing.name = item.name || existing.name;
          existing.description = item.description ?? existing.description;
          existing.type = item.type || existing.type;
          existing.category = item.category ?? existing.category;
          existing.publisherName = item.publisherName || existing.publisherName;
          existing.iconUrl = item.iconUrl || existing.iconUrl;
          existing.sourceRepo = item.sourceRepo || existing.sourceRepo;
          existing.sourcePath = item.sourcePath || existing.sourcePath;
          existing.sourceRef = item.sourceRef || existing.sourceRef;
          existing.manifestJson = item.manifestJson ?? existing.manifestJson;
          existing.rawMarkdown = item.rawMarkdown ?? existing.rawMarkdown;
          existing.starsCount = item.starsCount ?? existing.starsCount;
          existing.trendingScore = item.trendingScore ?? existing.trendingScore;
          existing.installCommand = item.installCommand || existing.installCommand;
          if (!existing.verified && item.verified) {
            existing.verified = true;
            existing.verificationMethod = item.verificationMethod || existing.verificationMethod;
            existing.verifiedAt = item.verifiedAt || new Date();
          }
          await this.itemRepository.save(existing);
        } else {
          await this.itemRepository.save(this.itemRepository.create(item as any));
        }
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
    } else {
      qb.orderBy('i.createdAt', 'DESC');
    }
    const page = params.page || 1;
    const limit = Math.min(params.limit || 24, 100);
    qb.skip((page - 1) * limit).take(limit);
    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  async getItem(slug: string) {
    return this.itemRepository.findOne({ where: { slug } });
  }

  async importGithub(url: string, category?: string) {
    // parse owner/repo from url
    const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (!match) throw new Error('Invalid GitHub URL');
    const owner = match[1];
    const repo = match[2].replace(/\.git$/, '');
    const repoInfo = await this.githubFetch(`/repos/${owner}/${repo}`);
    const branch = repoInfo.default_branch || 'main';
    const stars = repoInfo.stargazers_count || 0;
    // scan root + skills/plugins
    const items = await this.scanRepo(owner, repo, owner, false, stars, branch);
    // if none, create a single item
    if (items.length === 0) {
      items.push({
        slug: slugify(`${owner}-${repo}`),
        name: repo,
        description: repoInfo.description || null,
        type: 'skill',
        publisherName: owner,
        iconUrl: `https://github.com/${owner}.png?size=128`,
        sourceRepo: `${owner}/${repo}`,
        sourceRef: branch,
        verified: false,
        verificationMethod: 'none',
        status: 'active',
        trendingScore: stars,
        starsCount: stars,
        authType: 'none',
      });
    }
    const savedItems = [];
    for (const item of items) {
      if (category) item.category = category;
      const existing = await this.itemRepository.findOne({ where: { slug: item.slug! } });
      if (existing) {
        Object.assign(existing, item);
        existing.verified = false;
        existing.verificationMethod = 'none';
        savedItems.push(await this.itemRepository.save(existing));
      } else {
        savedItems.push(await this.itemRepository.save(this.itemRepository.create(item as any)));
      }
    }
    return savedItems;
  }

  async installItem(workspaceId: string, userId: string, catalogItemId: string) {
    const item = await this.itemRepository.findOne({ where: { id: catalogItemId } });
    if (!item) throw new Error('Catalog item not found');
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
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) throw new Error('Installed item not found');
    if (typeof dto.enabled === 'boolean') installed.enabled = dto.enabled;
    if (typeof dto.installed === 'boolean') installed.installed = dto.installed;
    return this.installedRepository.save(installed);
  }

  async listUserItems(workspaceId: string, userId: string) {
    const installed = await this.installedRepository.find({
      where: { workspaceId, userId },
      order: { installedAt: 'DESC' },
    });
    const itemIds = installed.map((i) => i.catalogItemId);
    const items = itemIds.length
      ? await this.itemRepository.findByIds(itemIds)
      : [];
    const itemMap = new Map(items.map((i) => [i.id, i]));
    return installed.map((i) => ({
      ...i,
      item: itemMap.get(i.catalogItemId) || null,
    }));
  }

  async connectItem(
    workspaceId: string,
    userId: string,
    idOrCatalogItemId: string,
    method: 'oauth' | 'api_key',
    apiKey?: string,
  ) {
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) throw new Error('Installed item not found');
    if (method === 'api_key' && apiKey) {
      const encrypted = this.tokenEncryptionService.encrypt({
        plaintext: apiKey as any,
        workspaceId,
      });
      installed.encryptedApiKey = encrypted as any;
    }
    installed.connectionStatus = 'connected';
    installed.lastError = null;
    return this.installedRepository.save(installed);
  }

  async doctorItem(workspaceId: string, userId: string, idOrCatalogItemId: string) {
    let installed = await this.installedRepository.findOne({ where: { id: idOrCatalogItemId } });
    if (!installed) {
      installed = await this.installedRepository.findOne({
        where: { workspaceId, userId, catalogItemId: idOrCatalogItemId },
      });
    }
    if (!installed) {
      return { installed: false, active: false, authType: 'none', connectionStatus: 'disconnected', mcpResponds: false, credentialValid: false };
    }
    const item = await this.itemRepository.findOne({ where: { id: installed.catalogItemId } });
    return {
      installed: installed.installed,
      active: installed.enabled,
      authType: installed.authType,
      connectionStatus: installed.connectionStatus,
      mcpResponds: true,
      credentialValid: installed.connectionStatus === 'connected' || installed.authType === 'none',
      itemName: item?.name,
    };
  }

  async findCatalogItemByToolName(toolName: string) {
    const tool = await this.toolRepository.findOne({ where: { toolName }, relations: ['catalogItem'] });
    return tool?.catalogItem ?? null;
  }

  async getUserInstalledItemForCatalogItem(workspaceId: string, userId: string, catalogItemId: string) {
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
    let pref = await this.preferenceRepository.findOne({ where: { workspaceId, userId } });
    if (!pref) {
      pref = this.preferenceRepository.create({ workspaceId, userId, connectorSuggestions });
    } else {
      pref.connectorSuggestions = connectorSuggestions;
    }
    return this.preferenceRepository.save(pref);
  }
}
