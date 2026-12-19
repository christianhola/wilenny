import { ResizableImage } from '@/advanced-text-editor/extensions/resizable-image/ResizableImage';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  margin: ${themeCssVariables.spacing[2]} 0;
`;

const StyledImage = styled.img`
  display: block;
  height: auto;
  max-width: 100%;
`;

const StyledCaption = styled.input`
  background: transparent;
  border: 1px solid transparent;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  outline: none;
  padding: ${themeCssVariables.spacing['0.5']} ${themeCssVariables.spacing[1]};
  text-align: center;
  width: 100%;

  &:focus {
    border-color: ${themeCssVariables.border.color.light};
  }
`;

export const PageImage = ResizableImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      caption: { default: '' },
    };
  },
});

export const PageImageView = ({
  node,
  updateAttributes,
  editor,
}: {
  node: { attrs: { src?: string; alt?: string; caption?: string } };
  updateAttributes: (attrs: Record<string, unknown>) => void;
  editor: { isEditable: boolean };
}) => {
  const { t } = useLingui();
  const [caption, setCaption] = useState(node.attrs.caption ?? '');

  const handleBlur = useCallback(() => {
    updateAttributes({ caption });
  }, [caption, updateAttributes]);

  return (
    <NodeViewWrapper className="page-image">
      <StyledWrapper>
        <StyledImage
          src={node.attrs.src}
          alt={node.attrs.alt ?? ''}
          draggable={false}
          contentEditable={false}
        />
        <StyledCaption
          type="text"
          value={caption}
          disabled={!editor.isEditable}
          placeholder={t`Add a caption…`}
          aria-label={t`Image caption`}
          onChange={(event) => setCaption(event.target.value)}
          onBlur={handleBlur}
        />
      </StyledWrapper>
      <NodeViewContent style={{ display: 'none' }} />
    </NodeViewWrapper>
  );
};
