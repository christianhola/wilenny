import { ToolCategory } from 'twenty-shared/ai';

import { ConnectorToolProvider } from 'src/engine/core-modules/tool-provider/providers/connector-tool.provider';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { NotionApiService } from 'src/modules/mcp-connectors/services/notion-api.service';

const WORKSPACE_ID = 'workspace-1';
const USER_ID = 'user-1';

const NOTION_READ_TOOLS = [
  'notion_search',
  'notion_get_page',
  'notion_list_block_children',
  'notion_query_database',
];
const NOTION_WRITE_TOOLS = ['notion_create_page', 'notion_append_block'];

const context = {
  workspaceId: WORKSPACE_ID,
  userId: USER_ID,
} as ToolContext;

const buildProvider = () => {
  const requestJson = jest.fn().mockResolvedValue({ results: [] });
  const notionApiService = new NotionApiService({} as never, {} as never);

  (notionApiService as unknown as { requestJson: typeof requestJson }).requestJson =
    requestJson;

  const accountService = {
    findForUser: jest.fn(),
  };
  const emptyService = { getToolDefinitions: () => [] };
  const mcpToolProvider = {
    isAvailable: jest.fn().mockResolvedValue(false),
    generateDescriptors: jest.fn().mockResolvedValue([]),
    execute: jest.fn(),
  };

  const provider = new ConnectorToolProvider(
    mcpToolProvider as never,
    accountService as never,
    // Gmail, Calendar, Drive, Docs, Sheets, Contacts, Canva, Vercel,
    // Cursor, Supabase and Linear.
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    emptyService as never,
    notionApiService,
  );

  return { provider, accountService, notionApiService, requestJson };
};

const findDescriptor = (
  descriptors: (ToolDescriptor | { name: string })[],
  name: string,
) => descriptors.find((descriptor) => descriptor.name === name) as ToolDescriptor;

describe('ConnectorToolProvider — Notion REST tools', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('generates the Notion tools when the user has a Notion account', async () => {
    const { provider, accountService } = buildProvider();

    accountService.findForUser.mockResolvedValue({
      appId: 'notion',
      workspaceId: WORKSPACE_ID,
      userId: USER_ID,
    });

    const descriptors = await provider.generateDescriptors(context);
    const notionNames = descriptors
      .map((descriptor) => descriptor.name)
      .filter((name) => name.startsWith('notion_'));

    expect(accountService.findForUser).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      userId: USER_ID,
      appId: 'notion',
    });
    expect(notionNames).toEqual([...NOTION_READ_TOOLS, ...NOTION_WRITE_TOOLS]);

    for (const name of NOTION_READ_TOOLS) {
      const descriptor = findDescriptor(descriptors, name);

      expect(descriptor.category).toBe(ToolCategory.MCP);
      expect(descriptor.isReadOnly).toBe(true);
      expect(descriptor.isDestructive).toBeUndefined();
      expect(descriptor.executionRef).toEqual({
        kind: 'static',
        toolId: `connector:notion:${name}`,
      });
    }

    for (const name of NOTION_WRITE_TOOLS) {
      const descriptor = findDescriptor(descriptors, name);

      expect(descriptor.category).toBe(ToolCategory.MCP);
      expect(descriptor.isDestructive).toBe(true);
      expect(descriptor.isReadOnly).toBeUndefined();
      expect(descriptor.executionRef).toEqual({
        kind: 'static',
        toolId: `connector:notion:${name}`,
      });
    }
  });

  it('returns zero Notion tools when the user has no Notion account', async () => {
    const { provider, accountService } = buildProvider();

    accountService.findForUser.mockResolvedValue(null);

    const descriptors = await provider.generateDescriptors(context);

    expect(
      descriptors.filter((descriptor) => descriptor.name.startsWith('notion_')),
    ).toEqual([]);
  });

  it('asks for approval before running a destructive Notion tool', async () => {
    const { provider, accountService, requestJson } = buildProvider();

    accountService.findForUser.mockResolvedValue({ appId: 'notion' });

    const descriptors = await provider.generateDescriptors(context);
    const createPage = findDescriptor(descriptors, 'notion_create_page');

    const blocked = await provider.execute({
      descriptor: createPage,
      args: { parentPageId: 'page-1', title: 'New page' },
      context,
    });

    expect(blocked.success).toBe(false);
    expect(blocked.message).toContain('requires approval');
    expect(requestJson).not.toHaveBeenCalled();

    const approved = await provider.execute({
      descriptor: createPage,
      args: { parentPageId: 'page-1', title: 'New page' },
      context: { ...context, approvedToolName: 'notion_create_page' },
    });

    expect(approved.success).toBe(true);
    expect(requestJson).toHaveBeenCalledTimes(1);
    expect(requestJson).toHaveBeenCalledWith({
      appId: 'notion',
      workspaceId: WORKSPACE_ID,
      userId: USER_ID,
      method: 'POST',
      url: 'https://api.notion.com/v1/pages',
      params: undefined,
      data: {
        parent: { page_id: 'page-1' },
        properties: {
          title: { title: [{ text: { content: 'New page' } }] },
        },
      },
      headers: {
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
    });
  });

  it('runs a read Notion tool without approval with the Notion headers', async () => {
    const { provider, accountService, requestJson } = buildProvider();

    accountService.findForUser.mockResolvedValue({ appId: 'notion' });

    const descriptors = await provider.generateDescriptors(context);
    const getPage = findDescriptor(descriptors, 'notion_get_page');

    const result = await provider.execute({
      descriptor: getPage,
      args: { pageId: 'page-1' },
      context,
    });

    expect(result.success).toBe(true);
    expect(requestJson).toHaveBeenCalledWith({
      appId: 'notion',
      workspaceId: WORKSPACE_ID,
      userId: USER_ID,
      method: 'GET',
      url: 'https://api.notion.com/v1/pages/page-1',
      params: undefined,
      data: undefined,
      headers: {
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
    });
  });
});
