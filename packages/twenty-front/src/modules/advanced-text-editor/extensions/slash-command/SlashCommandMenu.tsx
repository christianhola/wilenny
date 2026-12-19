import { styled } from '@linaria/react';
import { forwardRef, useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { type SlashCommandItem } from '@/advanced-text-editor/extensions/slash-command/SlashCommand';
import { type SlashCommandMenuProps } from '@/advanced-text-editor/extensions/slash-command/types/SlashCommandMenuProps';
import { SuggestionListItem } from '@/ui/suggestion/components/SuggestionListItem';
import { SuggestionMenu } from '@/ui/suggestion/components/SuggestionMenu';
import { type SuggestionMenuItemRenderProps } from '@/ui/suggestion/types/SuggestionMenuItemRenderProps';
import { type SuggestionMenuSection } from '@/ui/suggestion/types/SuggestionMenuSection';
import {
  PAGE_BLOCK_CATEGORY_LABELS,
  PAGE_BLOCK_CATEGORY_ORDER,
  type PageBlockMenuCategory,
} from '@/pages/constants/pageBlockMenuItems';

const getItemKey = (item: SlashCommandItem) => item.id;

const StyledSlashItem = styled.div<{ isSelected: boolean }>`
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: ${({ isSelected }) =>
    isSelected ? 'inset 2px 0 0 var(--t-color-lime9)' : 'none'};
`;

const StyledEmptyRow = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const CATEGORY_BY_SLASH_ID: Record<string, PageBlockMenuCategory> = {
  paragraph: 'text',
  h1: 'text',
  h2: 'text',
  h3: 'text',
  blockquote: 'text',
  card: 'text',
  whiteboard: 'text',
  section: 'text',
  highlight: 'text',
  toggleHeading1: 'text',
  toggleHeading2: 'text',
  toggleHeading3: 'text',
  bulletList: 'lists',
  orderedList: 'lists',
  taskList: 'lists',
  codeBlock: 'advanced',
  divider: 'advanced',
  mathBlock: 'advanced',
  inlineMath: 'advanced',
  date: 'advanced',
  now: 'advanced',
  toggle: 'advanced',
  template: 'advanced',
  studio: 'advanced',
  meeting: 'advanced',
  transcription: 'advanced',
  voice: 'advanced',
  files: 'media',
  automations: 'advanced',
  table: 'media',
  image: 'media',
  file: 'media',
  subPage: 'advanced',
  database: 'media',
  columns: 'advanced',
  tableOfContents: 'advanced',
};

const getItemSection = (item: SlashCommandItem): SuggestionMenuSection => {
  const category = CATEGORY_BY_SLASH_ID[item.id] ?? 'advanced';
  return {
    key: category,
    label: PAGE_BLOCK_CATEGORY_LABELS[category].id,
  };
};

export const SlashCommandMenu = forwardRef<unknown, SlashCommandMenuProps>(
  (props, ref) => {
    const { items, onSelect, editor, range, query } = props;

    const [prevSelectedIndex, setPrevSelectedIndex] = useState(0);
    const [prevQuery, setPrevQuery] = useState('');

    const handleKeyDown = useCallback(
      (event: KeyboardEvent, selectedIndex: number) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          editor.chain().focus().insertContentAt(range, `/${prevQuery}`).run();
          setTimeout(() => {
            setPrevSelectedIndex(prevSelectedIndex);
          }, 0);
          return true;
        }

        if (event.key === 'ArrowRight') {
          return true;
        }

        if (event.key === 'Enter' && items.length > 0) {
          setPrevQuery(query);
          setPrevSelectedIndex(selectedIndex);
        }

        return undefined;
      },
      [editor, range, prevQuery, prevSelectedIndex, items.length, query],
    );

    const renderItem = useCallback(
      ({
        item,
        isSelected,
        id,
      }: SuggestionMenuItemRenderProps<SlashCommandItem>) => {
        const Icon = item.icon;

        return (
          <StyledSlashItem isSelected={isSelected}>
          <SuggestionListItem
            id={id}
            startIcon={isDefined(Icon) ? <Icon /> : undefined}
            description={item.description}
            selected={isSelected}
            onSelect={() => {
              onSelect(item);
            }}
          >
            {item.title}
          </SuggestionListItem>
          </StyledSlashItem>
        );
      },
      [onSelect],
    );

    if (items.length === 0) {
      return (
        <StyledEmptyRow>
          <span>{query ? `No results for “${query}”` : 'No results'}</span>
        </StyledEmptyRow>
      );
    }

    return (
      <SuggestionMenu
        ref={ref}
        items={items}
        onSelect={onSelect}
        editor={editor}
        range={range}
        getItemKey={getItemKey}
        renderItem={renderItem}
        onKeyDown={handleKeyDown}
        getItemSection={getItemSection}
      />
    );
  },
);
