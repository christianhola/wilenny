import { Injectable } from '@nestjs/common';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import {
  type SearchHelpCenterInput,
  SearchHelpCenterInputZodSchema,
} from 'src/engine/core-modules/tool/tools/search-help-center-tool/search-help-center-tool.schema';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

// Wilenny has no documentation site yet, so the help-center search cannot
// reach an external service. Keep the tool registered (agents expect it)
// but have it answer honestly instead of querying the upstream docs.
const buildSearchFailedMessage = (query: string) =>
  `Could not search Wilenny documentation for "${query}". Do not guess menus, buttons, options or steps from memory: say you could not confirm them and offer to do the task when your tools can.`;

@Injectable()
export class SearchHelpCenterTool implements Tool {
  description =
    "Search Wilenny's documentation before saying how to do something in Wilenny, where it is or whether it exists. Name only the menus, buttons, options and steps its results show.";
  inputSchema = SearchHelpCenterInputZodSchema;
  isReadOnly = true;
  isOpenWorld = true;

  constructor(
    // Kept for DI compatibility; no external help center is queried yet.
    private readonly secureHttpClientService?: SecureHttpClientService,
  ) {}

  async execute(
    parameters: ToolInput,
    _context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const { query } = parameters as SearchHelpCenterInput;

    return {
      success: false,
      message: buildSearchFailedMessage(query),
      error: 'Wilenny documentation is not available yet.',
    };
  }
}
