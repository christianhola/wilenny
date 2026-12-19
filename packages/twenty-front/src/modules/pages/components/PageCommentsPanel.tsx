import React from 'react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import { type PageCommentRecord } from '@/modules/pages/types/PageBlockRecord';
import { LightButton } from 'twenty-ui/components/input';
import { IconCheck, IconMessage } from 'twenty-ui/icon';

const StyledPanel = styled.div`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  margin: 16px auto;
  max-width: 720px;
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledComment = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  padding: ${themeCssVariables.spacing[2]} 0;

  &:last-child {
    border-bottom: none;
  }
`;

const StyledMeta = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledTextarea = styled.textarea`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

type PageCommentsPanelProps = {
  pageId: string;
  comments: PageCommentRecord[];
  isLoading: boolean;
  onCreate: (body: string) => Promise<void>;
  onResolve: (commentId: string) => Promise<void>;
  onReopen: (commentId: string) => Promise<void>;
};

export const PageCommentsPanel = ({
  comments,
  isLoading,
  onCreate,
  onResolve,
  onReopen,
}: PageCommentsPanelProps) => {
  const { t } = useLingui();
  const [body, setBody] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const openComments = comments.filter(
    (comment) => (comment.status ?? 'open') === 'open',
  );

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setIsSubmitting(true);
    try {
      await onCreate(trimmed);
      setBody('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <StyledPanel>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <IconMessage size={16} />
        <strong>{t`Comments`}</strong>
      </div>
      {isLoading && <div aria-live="polite">{t`Loading comments…`}</div>}
      {!isLoading && openComments.length === 0 && (
        <div>{t`No open comments.`}</div>
      )}
      {openComments.map((comment) => (
        <StyledComment key={comment.id}>
          <StyledMeta>
            {comment.createdBy?.name ?? t`Unknown`} ·{' '}
            {comment.createdAt
              ? new Date(comment.createdAt).toLocaleString()
              : ''}
          </StyledMeta>
          <div>{comment.body}</div>
          <div style={{ marginTop: 4 }}>
            <LightButton
              title={t`Resolve`}
              onClick={() => void onResolve(comment.id)}
            >
              <IconCheck size={14} />
              {t`Resolve`}
            </LightButton>
          </div>
        </StyledComment>
      ))}
      {comments
        .filter((comment) => (comment.status ?? 'open') !== 'open')
        .map((comment) => (
          <StyledComment key={comment.id}>
            <StyledMeta>
              {comment.createdBy?.name ?? t`Unknown`} ·{' '}
              {comment.createdAt
                ? new Date(comment.createdAt).toLocaleString()
                : ''}{' '}
              · {t`Resolved`}
            </StyledMeta>
            <div style={{ opacity: 0.6 }}>{comment.body}</div>
            <div style={{ marginTop: 4 }}>
              <LightButton
                title={t`Reopen`}
                onClick={() => void onReopen(comment.id)}
              >
                {t`Reopen`}
              </LightButton>
            </div>
          </StyledComment>
        ))}
      <div style={{ marginTop: 8 }}>
        <StyledTextarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t`Add a comment…`}
          aria-label={t`Add a comment`}
          rows={3}
        />
        <div style={{ marginTop: 4 }}>
          <LightButton
            title={t`Send`}
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || !body.trim()}
          >
            {t`Send`}
          </LightButton>
        </div>
      </div>
    </StyledPanel>
  );
};
```

Wait, I used React.useState but imported React at bottom. Better import React at top. Let me fix import. I'll add `import React from 'react';` at top. But file already... Let me adjust: move import to top. I'll str_replace.<|end|><|start|>Assistant to=bash<|channel|><|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
cd /c/Users/Christian/Desktop/wilenny\ mcp\ y\ mas/wilenny-edit && python3 -c "" 2>/dev/null; echo skip