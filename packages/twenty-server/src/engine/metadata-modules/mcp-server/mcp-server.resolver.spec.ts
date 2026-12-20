import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

import { McpServerResolver } from './mcp-server.resolver';
import { McpServerService } from './mcp-server.service';

describe('McpServerResolver', () => {
  let resolver: McpServerResolver;
  const mcpServerService = {
    create: jest.fn(),
  } as unknown as jest.Mocked<McpServerService>;

  const mockWorkspace = { id: 'workspace-id' } as WorkspaceEntity;

  beforeEach(() => {
    resolver = new McpServerResolver(mcpServerService);
    jest.clearAllMocks();
  });

  it('creates an MCP server through McpServerService', async () => {
    const input = {
      name: 'example_server',
      label: 'Example server',
      url: 'https://mcp.example.com/mcp',
    } as any;
    const expected = { id: 'mcp-server-id', ...input } as any;
    mcpServerService.create.mockResolvedValue(expected);

    const result = await resolver.createMcpServer(
      input,
      mockWorkspace,
      'user-workspace-id',
    );

    expect(mcpServerService.create).toHaveBeenCalledWith(
      input,
      'workspace-id',
      'user-workspace-id',
    );
    expect(result).toBe(expected);
  });
});
