import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { msg } from '@lingui/core/macro';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconPlus, IconSearch } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import {
  PAGE_BLOCK_CATEGORY_LABELS,
  PAGE_BLOCK_CATEGORY_ORDER,
  PAGE_BLOCK_MENU_ITEMS,
  type PageBlockMenuCategory,
} from '@/pages/constants/pageBlockMenuItems';
import {
  insertBlockAtEnd,
  insertBlockBelowCurrent,
  insertSubPageBlockBelowCurrent,
} from '@/pages/utils/insertBlockAtPosition';
import { type Editor } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import { buildPageEditorExtensions } from '@/pages/utils/buildPageEditorExtensions';
import { useDirectFileUpload } from '@/file/hooks/useDirectFileUpload';
import { FileFolder } from '~/generated-metadata/graphql';
import { insertUploadingImage } from '@/advanced-text-editor/utils/insertUploadingImage';

/* Menú de inserción del botón “+”: buscador arriba, categorías
   (Texto, Listas, Medios, Avanzado), icono de línea fina por tipo y
   descripción corta en gris a la derecha. Se navega con flechas y Enter,
   se cierra con Escape. Apertura de 140 ms con escala desde 0.96. */

const StyledWrapper = styled.div`
  position: relative;
`;

const StyledPlusButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  height: ${themeCssVariables.spacing[6]};
  justify-content: center;
  padding: 0;
  transition:
    background-color 140ms ease,
    color 140ms ease;
  width: ${themeCssVariables.spacing[6]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid var(--t-color-lime9);
    outline-offset: 2px;
  }
`;

const StyledMenu = styled.div`
  animation: page-block-menu-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  left: ${themeCssVariables.spacing[8]};
  min-width: 320px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  top: 0;
  transform-origin: left top;
  z-index: 50;

  @keyframes page-block-menu-in {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const StyledSearchRow = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledSearchInput = styled.input`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  outline: none;
  width: 100%;

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
  }
`;

const StyledCategoryLabel = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[2]}
    ${themeCssVariables.spacing[1]};
`;

const StyledItem = styled.button<{ isSelected: boolean }>`
  align-items: center;
  background-color: ${({ isSelected }) =>
    isSelected
      ? themeCssVariables.background.transparent.light
      : 'transparent'};
  box-shadow: ${({ isSelected }) =>
    isSelected ? 'inset 2px 0 0 var(--t-color-lime9)' : 'none'};
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
  text-align: left;
  transition: background-color 140ms ease;
  width: 100%;

  svg {
    flex: none;
  }
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  margin-left: auto;
  padding-left: ${themeCssVariables.spacing[4]};
  white-space: nowrap;
`;

const StyledEmptyRow = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[2]};
`;

type MenuEntry = {
  itemId: string;
  category: PageBlockMenuCategory;
};

type PageBlockInsertMenuProps = {
  editor: Editor;
  /** Posición tras el bloque actual; undefined = al final de la página. */
  afterPos?: number;
  buttonLabel: string;
};

export const PageBlockInsertMenu = ({
  editor,
  afterPos,
  buttonLabel,
}: PageBlockInsertMenuProps) => {
  const { t, i18n } = useLingui();
  const theme = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const { uploadFile } = useDirectFileUpload();
  const uploadImage = useCallback(
    async (file: File) => {
      const uploaded = await uploadFile(file, {
        fileFolder: FileFolder.FilesField,
      });
      return { fileId: uploaded.id, url: uploaded.url };
    },
    [uploadFile],
  );
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const DESCRIPTION_BY_ID: Record<string, ReturnType<typeof msg>> = {
    paragraph: msg`Plain text paragraph`,
    h1: msg`Large section heading`,
    h2: msg`Medium section heading`,
    h3: msg`Small section heading`,
    blockquote: msg`Highlighted quotation`,
    bulletList: msg`Unordered list with bullets`,
    orderedList: msg`Numbered list`,
    taskList: msg`List with checkboxes`,
    codeBlock: msg`Block of code`,
    divider: msg`Horizontal rule`,
    table: msg`Grid of rows and columns`,
    image: msg`Insert an image`,
    file: msg`Upload a file or an image`,
    subPage: msg`Create a sub-page inside this page`,
        database: msg({ id: 'database.description', message: 'Records table' }),
    columns: msg({ id: 'page.columns', message: 'Columns' }),
    toggle: msg({ id: 'page.toggle', message: 'Toggle' }),
    tableOfContents: msg({
      id: 'page.tableOfContents',
      message: 'Table of contents',
    }),
  };

  const TITLE_BY_ID: Record<string, ReturnType<typeof msg>> = {
    paragraph: msg`Text`,
    h1: msg`Heading 1`,
    h2: msg`Heading 2`,
    h3: msg`Heading 3`,
    blockquote: msg`Quote`,
    bulletList: msg`Bullet List`,
    orderedList: msg`Ordered List`,
    taskList: msg`Check List`,
    codeBlock: msg`Code Block`,
    divider: msg`Divider`,
    table: msg`Table`,
    image: msg`Image`,
    file: msg`File`,
    subPage: msg`Page`,
        database: msg({ id: 'database.title', message: 'Database' }),
    columns: msg({ id: 'page.columns', message: 'Columns' }),
    toggle: msg({ id: 'page.toggle', message: 'Toggle' }),
    tableOfContents: msg({
      id: 'page.tableOfContents',
      message: 'Table of contents',
    }),
  };

  const entries = useMemo<MenuEntry[]>(() => {
    const normalized = query.trim().toLowerCase();
    return PAGE_BLOCK_MENU_ITEMS.filter((item) => {
      if (!normalized) return true;
      const title = i18n._(TITLE_BY_ID[item.id] ?? msg`Text`).toLowerCase();
      const description = i18n
        ._((DESCRIPTION_BY_ID[item.id] ?? msg`Text`) as never)
        .toLowerCase();
      return title.includes(normalized) || description.includes(normalized);
    }).map((item) => ({ itemId: item.id, category: item.category }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, i18n]);

  const clampedIndex =
    entries.length > 0 ? Math.min(selectedIndex, entries.length - 1) : 0;

  const selectedItem = entries[clampedIndex]
    ? PAGE_BLOCK_MENU_ITEMS.find(
        (candidate) => candidate.id === entries[clampedIndex].itemId,
      )
    : undefined;
  const previewContent = selectedItem
    ? { type: 'doc', content: [selectedItem.createNode()] }
    : { type: 'doc', content: [{ type: 'paragraph' }] };

  const previewEditor = useEditor({
    extensions: buildPageEditorExtensions({}),
    content: previewContent as never,
    editable: false,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!previewEditor) return;
    previewEditor.commands.setContent(previewContent as never);
  }, [previewEditor, previewContent]);

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(0);
  }, []);

  const choose = useCallback(
    (itemId: string) => {
      if (itemId === 'image') {
        setImageError(null);
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            insertUploadingImage({
              editor,
              file,
              pos: isDefined(afterPos) ? afterPos : undefined,
              onImageUpload: uploadImage,
              onImageUploadError: (error) => {
                setImageError(
                  error instanceof Error
                    ? error.message
                    : t`Could not upload image.`,
                );
              },
            });
          } catch (error) {
            setImageError(
              error instanceof Error ? error.message : t`Could not upload image.`,
            );
          }
        };
        input.click();
        close();
        return;
      }
      if (itemId === 'subPage') {
        void (async () => {
          const createdId = await insertSubPageBlockBelowCurrent(
            editor,
            isDefined(afterPos) ? afterPos : undefined,
          );
          if (createdId) {
            const created = editor.view.dom.querySelector<HTMLElement>(
              `[data-subpage-open="${createdId}"]`,
            );
            created?.click();
          }
        })();
      } else if (isDefined(afterPos)) {
        insertBlockBelowCurrent(editor, itemId, afterPos);
      } else {
        insertBlockAtEnd(editor, itemId);
      }
      close();
    },
    [editor, afterPos, close],
  );

  useEffect(() => {
    if (!isOpen) return;
    searchRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        close();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen, close]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      editor.chain().focus(null, { scrollIntoView: false }).run();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((current) =>
        entries.length > 0 ? (current + 1) % entries.length : 0,
      );
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((current) =>
        entries.length > 0
          ? (current - 1 + entries.length) % entries.length
          : 0,
      );
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const entry = entries[clampedIndex];
      if (entry) choose(entry.itemId);
    }
  };

  const grouped = useMemo(() => {
    return PAGE_BLOCK_CATEGORY_ORDER.map((category) => ({
      category,
      items: entries.filter((entry) => entry.category === category),
    })).filter((group) => group.items.length > 0);
  }, [entries]);

  let runningIndex = -1;

  return (
    <StyledWrapper ref={wrapperRef}>
      <StyledPlusButton
        type="button"
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => {
          setIsOpen((current) => !current);
          setQuery('');
          setSelectedIndex(0);
        }}
      >
        <IconPlus size={theme.icon.size.md} />
      </StyledPlusButton>
      {isOpen && (
        <StyledMenu
          role="menu"
          aria-label={t`Insert block`}
          onKeyDown={handleKeyDown}
        >
          <StyledSearchRow>
            <IconSearch size={theme.icon.size.md} />
            <StyledSearchInput
              ref={searchRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedIndex(0);
              }}
              placeholder={t`Search block types…`}
              aria-label={t`Search block types`}
            />
          </StyledSearchRow>
          {imageError && (
            <StyledEmptyRow role="alert">{imageError}</StyledEmptyRow>
          )}
          {entries.length === 0 && (
            <StyledEmptyRow>{t`No results`}</StyledEmptyRow>
          )}
          {previewEditor && (
            <div
              style={{
                borderTop: '1px solid var(--t-border-color-light, #ddd)',
                margin: '4px 0',
                padding: '8px',
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
                {t`Preview`}
              </div>
              <EditorContent editor={previewEditor} />
            </div>
          )}
          {grouped.map(({ category, items }) => (
            <div key={category}>
              <StyledCategoryLabel>
                {i18n._(PAGE_BLOCK_CATEGORY_LABELS[category])}
              </StyledCategoryLabel>
              {items.map((entry) => {
                runningIndex += 1;
                const item = PAGE_BLOCK_MENU_ITEMS.find(
                  (candidate) => candidate.id === entry.itemId,
                );
                if (!isDefined(item)) return null;
                const Icon = item.icon;
                const isSelected = runningIndex === clampedIndex;
                return (
                  <StyledItem
                    key={entry.itemId}
                    type="button"
                    role="menuitem"
                    isSelected={isSelected}
                    aria-selected={isSelected}
                    onMouseEnter={() => setSelectedIndex(runningIndex)}
                    onClick={() => choose(entry.itemId)}
                  >
                    <Icon size={theme.icon.size.md} />
                    <span>
                      {i18n._(
                        (TITLE_BY_ID[entry.itemId] ?? msg`Text`) as never,
                      )}
                    </span>
                    <StyledDescription>
                      {i18n._(
                        (DESCRIPTION_BY_ID[entry.itemId] ??
                          msg`Text`) as never,
                      )}
                    </StyledDescription>
                  </StyledItem>
                );
              })}
            </div>
          ))}
        </StyledMenu>
      )}
    </StyledWrapper>
  );
};
