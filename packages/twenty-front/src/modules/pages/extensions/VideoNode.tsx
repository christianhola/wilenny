import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';
import { IconTrash } from 'twenty-ui/icon';

const StyledWrapper = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  margin: ${themeCssVariables.spacing[2]} 0;
  overflow: hidden;
`;

const StyledToolbar = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.transparent.light};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledInput = styled.input`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing['0.5']} ${themeCssVariables.spacing[1]};
`;

const StyledError = styled.div`
  color: ${themeCssVariables.font.color.danger};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledIframe = styled.iframe`
  border: 0;
  display: block;
  height: 360px;
  width: 100%;
`;

const getEmbedUrl = (url: string): string | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
      const match = parsed.pathname.match(/^\/embed\/([^/]+)/);
      if (match) return `https://www.youtube.com/embed/${match[1]}`;
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === 'vimeo.com') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
    if (host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/^\/video\/(\d+)/);
      if (match) return `https://player.vimeo.com/video/${match[1]}`;
    }
  } catch {
    return null;
  }
  return null;
};

export const VideoNodeView = ({
  node,
  updateAttributes,
  deleteNode,
  editor,
}: {
  node: { attrs: { url?: string | null; title?: string | null } };
  updateAttributes: (attrs: Record<string, unknown>) => void;
  deleteNode: () => void;
  editor: { isEditable: boolean };
}) => {
  const { t } = useLingui();
  const [url, setUrl] = useState(node.attrs.url ?? '');
  const [title, setTitle] = useState(node.attrs.title ?? '');
  const embedUrl = getEmbedUrl(url);

  const handleBlur = useCallback(() => {
    updateAttributes({ url, title });
  }, [url, title, updateAttributes]);

  return (
    <StyledWrapper>
      <StyledToolbar contentEditable={false}>
        <StyledInput
          type="url"
          value={url}
          disabled={!editor.isEditable}
          placeholder={t`Paste a YouTube or Vimeo link`}
          aria-label={t`Video URL`}
          onChange={(event) => setUrl(event.target.value)}
          onBlur={handleBlur}
        />
        <StyledInput
          type="text"
          value={title}
          disabled={!editor.isEditable}
          placeholder={t`Title`}
          aria-label={t`Video title`}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={handleBlur}
        />
        {editor.isEditable && (
          <button type="button" onClick={deleteNode} aria-label={t`Delete video`}>
            <IconTrash size={16} />
          </button>
        )}
      </StyledToolbar>
      {url && !embedUrl && (
        <StyledError role="alert">{t`Invalid video link.`}</StyledError>
      )}
      {embedUrl && (
        <StyledIframe
          src={embedUrl}
          title={title || t`Video`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </StyledWrapper>
  );
};

export const VideoNode = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      url: { default: '' },
      title: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="video"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-type': 'video' }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(VideoNodeView);
  },
});
```
Need import deleteNode type? Fine.

Now add to buildPageEditorExtensions. Add import VideoNode and include in array. Also add menu item 'video'. Let's edit.<|end|><|start|>start|> assistants to=str_replace<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="path">
wilenny-edit/packages/twenty-front/src/modules/pages/utils/buildPageEditorExtensions.ts