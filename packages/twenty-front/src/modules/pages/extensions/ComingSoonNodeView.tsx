import { NodeViewWrapper } from '@tiptap/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const ComingSoonNodeView = ({ node }: { node: { attrs?: { label?: string } } }) => {
  const label = node?.attrs?.label ?? 'Próximamente';
  return (
    <NodeViewWrapper>
      <div
        style={{
          border: `1px dashed ${themeCssVariables.border.color.light}`,
          borderRadius: themeCssVariables.border.radius.md,
          color: themeCssVariables.font.color.secondary,
          fontFamily: themeCssVariables.font.family,
          fontSize: themeCssVariables.font.size.sm,
          padding: themeCssVariables.spacing[3],
        }}
      >
        {label} — Próximamente
      </div>
    </NodeViewWrapper>
  );
};
