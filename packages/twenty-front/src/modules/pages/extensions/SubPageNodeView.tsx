import { usePages } from '@/pages/hooks/usePages';
import { savePageHistoryState } from '@/pages/utils/pageHistory';
import { usePageEditorContext } from '@/pages/utils/pageEditorContext';
import { NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconFile } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledWrapper = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[1]};
  transition: background-color 140ms ease;
  &:hover { background-color: ${themeCssVariables.background.transparent.lighter}; }
  .subpage-label { opacity: 0; transition: opacity 140ms ease; }
  &:hover .subpage-label { opacity: 1; }
`;
const StyledRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;
const StyledIcon = styled.span`
  align-items: center;
  display: inline-flex;
  flex: none;
  font-size: 24px;
  justify-content: center;
  line-height: 1;
  width: 24px;
`;
const StyledTitleButton = styled.button`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  overflow: hidden;
  padding: 0;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  &:hover { text-decoration: underline; }
`;
const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
`;
const StyledMeta = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  margin-top: ${themeCssVariables.spacing[1]};
  padding-top: ${themeCssVariables.spacing[1]};
`;

export const SubPageNodeView = ({ node, editor }: NodeViewProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const theme = useTheme();
  const context = usePageEditorContext();
  const { pages } = usePages();
  const targetPageId = String(node.attrs?.pageId ?? '');
  const child = useMemo(() => pages.find((page) => page.id === targetPageId), [pages, targetPageId]);
  const childCount = useMemo(() => pages.filter((page) => page.parentPageId === targetPageId).length, [pages, targetPageId]);
  const title = child?.title?.trim() ? child.title : t`Untitled`;
  const updated = child?.updatedAt ? new Date(child.updatedAt).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' }) : null;
  const metaParts = [
    childCount === 1 ? t`1 sub-page` : t`${childCount} sub-pages`,
    ...(updated ? [updated] : []),
  ].join(' · ');

  return (
    <NodeViewWrapper>
      <StyledWrapper data-subpage-id={targetPageId} data-testid="subpage-block">
        <StyledRow>
          <StyledIcon aria-hidden>
            {child?.icon ? child.icon : <IconFile size={theme.icon.size.md} />}
          </StyledIcon>
          <StyledTitleButton
            type="button"
            data-subpage-open={targetPageId}
            onClick={() => {
              if (!targetPageId) return;
              savePageHistoryState(context?.pageId ?? '', editor.state.selection.anchor);
              navigate(getAppPath(AppPath.Pages, { pageId: targetPageId }));
            }}
          >
            {title}
          </StyledTitleButton>
          <StyledLabel className="subpage-label">{t`Sub-page`}</StyledLabel>
        </StyledRow>
        <StyledMeta>{metaParts}</StyledMeta>
      </StyledWrapper>
    </NodeViewWrapper>
  );
};
