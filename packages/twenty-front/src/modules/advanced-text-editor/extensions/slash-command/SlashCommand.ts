import { i18n } from '@lingui/core';
import { Extension, type Editor, type Range } from '@tiptap/core';
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';
import { type IconComponent } from 'twenty-ui/icon';

import { DEFAULT_SLASH_COMMANDS } from '@/advanced-text-editor/extensions/slash-command/DefaultSlashCommands';
import { SlashCommandMenu } from '@/advanced-text-editor/extensions/slash-command/SlashCommandMenu';
import { type SlashCommandMenuProps } from '@/advanced-text-editor/extensions/slash-command/types/SlashCommandMenuProps';
import { type SlashCommandConfig } from '@/advanced-text-editor/extensions/slash-command/types/SlashCommandConfig';
import { createSuggestionRenderLifecycle } from '@/ui/suggestion/components/createSuggestionRenderLifecycle';

export type SlashCommandItem = {
  id: string;
  title: string;
  description?: string;
  icon?: IconComponent;
  keywords?: string[];
  isActive?: () => boolean;
  isVisible?: () => boolean;
  command: (options: { editor: Editor; range: Range }) => void;
};

const createSlashCommandItem = (
  config: SlashCommandConfig,
  editor: Editor,
): SlashCommandItem => ({
  id: config.id,
  title: i18n._(config.title),
  description: i18n._(config.description),
  icon: config.icon,
  keywords: config.keywords.map((keyword) => i18n._(keyword)),
  isActive: () => config.getIsActive(editor),
  isVisible: () => config.getIsVisible(editor),
  command: ({ editor: ed, range }) => {
    recordSlashUsage(config.id);
    const onSelect = config.getOnSelect(ed, range);
    onSelect();
  },
});

const filterVisibleItems = (items: SlashCommandItem[]): SlashCommandItem[] => {
  return items.filter((item) => item.isVisible?.() ?? true);
};

const filterByQuery = (
  items: SlashCommandItem[],
  query: string,
): SlashCommandItem[] => {
  if (!query.trim()) {
    return items;
  }

  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    const searchableText =
      `${item.title} ${(item.keywords ?? []).join(' ')}`.toLowerCase();
    return searchableText.includes(normalizedQuery);
  });
};

const PAGE_SLASH_RECENCY_STORAGE_KEY = 'pages-slash-recency-v1';

const readSlashRecency = (): string[] => {
  try {
    const raw = localStorage.getItem(PAGE_SLASH_RECENCY_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
};

const recordSlashUsage = (id: string) => {
  try {
    const next = [id, ...readSlashRecency().filter((item) => item !== id)];
    localStorage.setItem(
      PAGE_SLASH_RECENCY_STORAGE_KEY,
      JSON.stringify(next.slice(0, 20)),
    );
  } catch {
    // Storage can be unavailable; ordering simply falls back to defaults.
  }
};

const sortByRecency = (items: SlashCommandItem[]): SlashCommandItem[] => {
  const recency = readSlashRecency();
  if (recency.length === 0) return items;
  const rank = new Map(recency.map((id, index) => [id, index]));
  return [...items].sort((a, b) => {
    const rankA = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const rankB = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return rankA - rankB;
  });
};

const buildItems = (
  editor: Editor,
  query: string,
  options?: SlashCommandOptions,
): SlashCommandItem[] => {
  const commands = options?.commands ?? DEFAULT_SLASH_COMMANDS;
  const allItems = commands.map((config) =>
    createSlashCommandItem(config, editor),
  );
  const visibleItems = filterVisibleItems(allItems).filter(
    (item) => !options?.allowedIds || options.allowedIds.includes(item.id),
  );
  const filtered = filterByQuery(visibleItems, query);
  return options?.sortByRecency && !query.trim()
    ? sortByRecency(filtered)
    : filtered;
};

export type SlashCommandOptions = {
  suggestions: Omit<SuggestionOptions, 'editor'>;
  commands?: SlashCommandConfig[];
  allowedIds?: string[];
  sortByRecency?: boolean;
};

export const SlashCommand = Extension.create<SlashCommandOptions>({
  name: 'slash-command',
  addOptions: () => {
    return {
      suggestions: {
        char: '/',
        allowedPrefixes: null,
        command: ({ editor, range, props }) => {
          props.command({ editor, range });
        },
      },
    };
  },
  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestions,
        items: ({ query, editor: ed }) => buildItems(ed, query, this.options),
        render: () =>
          createSuggestionRenderLifecycle<
            SlashCommandItem,
            SlashCommandMenuProps
          >(
            {
              component: SlashCommandMenu,
              getMenuProps: ({ items, onSelect, editor, range, query }) => ({
                items,
                onSelect,
                editor,
                range,
                query,
              }),
            },
            this.editor,
          ),
      }),
    ];
  },
});
