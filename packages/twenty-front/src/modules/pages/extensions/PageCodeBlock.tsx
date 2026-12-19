import { CodeBlock } from '@tiptap/extension-code-block';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const LANGUAGES = [
  'plaintext',
  'javascript',
  'typescript',
  'json',
  'sql',
  'bash',
  'python',
  'css',
  'html',
];

const StyledWrapper = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  margin: ${themeCssVariables.spacing[2]} 0;
  overflow: hidden;
`;

const StyledToolbar = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.transparent.light};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledSelect = styled.select`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing['0.5']} ${themeCssVariables.spacing[1]};
`;

const StyledCopyButton = styled.button`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  margin-left: auto;
  padding: ${themeCssVariables.spacing['0.5']} ${themeCssVariables.spacing[2]};
`;

const StyledCode = styled.pre`
  background-color: ${themeCssVariables.background.primary};
  font-family: ${themeCssVariables.font.familyMono};
  font-size: ${themeCssVariables.font.size.sm};
  margin: 0;
  overflow-x: auto;
  padding: ${themeCssVariables.spacing[3]};
  white-space: pre;
`;

export const PageCodeBlockView = ({
  node,
  updateAttributes,
  editor,
}: {
  node: { attrs: { language?: string | null }; textContent: string };
  updateAttributes: (attrs: Record<string, unknown>) => void;
  editor: { isEditable: boolean };
}) => {
  const { t } = useLingui();
  const [copied, setCopied] = useState(false);
  const language = node.attrs.language || 'plaintext';

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }, [node.textContent]);

  return (
    <NodeViewWrapper as="div" className="page-code-block">
      <StyledWrapper>
        <StyledToolbar contentEditable={false}>
          <StyledSelect
            value={language}
            disabled={!editor.isEditable}
            aria-label={t`Code language`}
            onChange={(event) =>
              updateAttributes({ language: event.target.value })
            }
          >
            {LANGUAGES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </StyledSelect>
          <StyledCopyButton type="button" onClick={() => void handleCopy()}>
            {copied ? t`Copied` : t`Copy`}
          </StyledCopyButton>
        </StyledToolbar>
        <NodeViewContent as={StyledCode} className={`language-${language}`} />
      </StyledWrapper>
    </NodeViewWrapper>
  );
};

export const PageCodeBlock = CodeBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(PageCodeBlockView);
  },
});
```
Need NodeViewContent accepts `as` styled component? It should accept element or component. Use `as="pre"` and className. But StyledCode is styled.pre; passing as={StyledCode} may work. Let's use `NodeViewContent as="pre" className="..."` and wrap? Simpler:
```
<NodeViewContent as="pre" className={`...`} />
```
with inline style? We want styling. Use `NodeViewContent as={StyledCode}`. Should be okay.

Now update buildPageEditorExtensions to use PageCodeBlock instead of CodeBlock. Need import PageCodeBlock and remove CodeBlock import? CodeBlock still used? Only in array. Replace `CodeBlock,` with `PageCodeBlock,`. And import. Let's edit.<|end|><|start|> assistants to=run_terminal_command<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
cd /c/Users/Christian/Desktop/Wilenny\ mcp\ y\ mas/wilenny-edit && python3 - <<'PY'
import re
p='packages/twenty-front/src/modules/pages/utils/buildPageEditorExtensions.ts'
s=open(p).read()
s=s.replace("import { CodeBlock } from '@tiptap/extension-code-block';\n","import { CodeBlock } from '@tiptap/extension-code-block';\nimport { PageCodeBlock } from '@/pages/extensions/PageCodeBlock';\n")
s=s.replace("  CodeBlock,\n","  PageCodeBlock,\n")
open(p,'w').write(s)
print('done')
PY
grep -n "PageCodeBlock\|CodeBlock" packages/twenty-front/src/modules/pages/utils/buildPageEditorExtensions.ts