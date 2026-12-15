import { styled } from '@linaria/react';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { IconListDetails } from 'twenty-ui/icon';

export type TocHeading = {
  text: string;
  level: number;
  position: number;
};

/* Lee los títulos h1/h2/h3 del documento en orden. Los de dentro de un
   toggle cuentan (siguen siendo títulos de la página); se excluyen los
   títulos vacíos, sin texto que mostrar. */
export const collectHeadings = (doc: ProseMirrorNode): TocHeading[] => {
  const headings: TocHeading[] = [];
  doc.descendants((node, position) => {
    if (node.type.name === TIPTAP_NODE_TYPES.HEADING) {
      const text = node.textContent.trim();
      if (text.length > 0) {
        headings.push({
          text,
          level: Number(node.attrs.level ?? 2),
          position,
        });
      }
    }
    return true;
  });
  return headings;
};

const StyledWrapper = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  margin-bottom: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
`;

const StyledTitle = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[2]};
  text-transform: uppercase;
`;

const StyledList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const StyledItem = styled.li<{ level: number }>`
  margin: 0;
  padding-left: ${({ level }) => `${(level - 1) * 20}px`};
`;

const StyledLink = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: block;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
  transition: background-color 140ms ease;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }
`;

const StyledEmpty = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const headingsSignature = (headings: TocHeading[]): string =>
  headings.map(({ text, level, position }) => `${position}:${level}:${text}`).join('|');

const scrollToHeading = (editor: Editor, position: number) => {
  const dom = editor.view.nodeDOM(position);
  if (dom instanceof HTMLElement) {
    dom.scrollIntoView({ behavior: 'smooth', block: 'start' });
    dom.focus?.({ preventScroll: true });
  }
};

export const TableOfContentsNodeView = ({ editor }: NodeViewProps) => {
  const { i18n } = useLingui();
  const theme = useTheme();
  const [headings, setHeadings] = useState<TocHeading[]>(() =>
    collectHeadings(editor.state.doc),
  );
  const signatureRef = useRef(headingsSignature(headings));

  useEffect(() => {
    const update = () => {
      const next = collectHeadings(editor.state.doc);
      const signature = headingsSignature(next);
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        setHeadings(next);
      }
    };
    update();
    editor.on('update', update);
    editor.on('transaction', update);
    return () => {
      editor.off('update', update);
      editor.off('transaction', update);
    };
  }, [editor]);

  const handleJump = useCallback(
    (position: number) => {
      scrollToHeading(editor, position);
      try {
        editor.commands.setTextSelection(position + 1);
      } catch {
        // La posición ya no existe: el índice se actualiza en el siguiente cambio.
      }
    },
    [editor],
  );

  const tocTitle = i18n._(msg({ id: 'page.tableOfContents', message: 'Table of contents' }));

  if (headings.length === 0) {
    return (
      <NodeViewWrapper>
        <StyledWrapper data-testid="table-of-contents-block">
          <StyledTitle>
            <IconListDetails size={theme.icon.size.md} aria-hidden />
            {tocTitle}
          </StyledTitle>
          <StyledEmpty>
            {i18n._(msg({ id: 'page.tocEmpty', message: 'No headings yet. Add a heading to see it here.' }))}
          </StyledEmpty>
        </StyledWrapper>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper>
      <StyledWrapper data-testid="table-of-contents-block">
        <StyledTitle>
          <IconListDetails size={theme.icon.size.md} aria-hidden />
          {tocTitle}
        </StyledTitle>
        <StyledList>
          {headings.map((heading, index) => (
            <StyledItem key={`${heading.position}-${index}`} level={heading.level}>
              <StyledLink
                type="button"
                data-toc-target={heading.position}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleJump(heading.position)}
              >
                {heading.text}
              </StyledLink>
            </StyledItem>
          ))}
        </StyledList>
      </StyledWrapper>
    </NodeViewWrapper>
  );
};
