import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPanel = styled.div`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  margin: 16px auto;
  max-width: 720px;
  padding: ${themeCssVariables.spacing[3]};
`;

export const PageCommentsPanel = () => {
  const { t } = useLingui();
  return (
    <StyledPanel>
      <strong>{t`Comments`}</strong>
      <p>
        {t`Persistent comments need a new backend table that is not created yet. The UI is ready but disabled until the schema is approved.`}
      </p>
      <textarea
        disabled
        placeholder={t`Add a comment…`}
        aria-label={t`Add a comment`}
        style={{ width: '100%' }}
      />
    </StyledPanel>
  );
};
```
Now add state and button. Import component. Add `isCommentsOpen` state. Add button with IconMessage? Check icon. Use IconMessage or IconComment. Let's check.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
cd /c/Users/Christian/Desktop/Wilenny\ mcp\ y\ mas/wilenny-edit && grep -rn "IconMessage\|IconComment" packages/twenty-ui/src/icon/index.ts | head