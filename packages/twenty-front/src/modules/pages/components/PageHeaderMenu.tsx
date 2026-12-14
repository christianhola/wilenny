import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  IconCopy,
  IconDotsVertical,
  IconDownload,
  IconFile,
  IconLink,
  IconSearch,
  IconLock,
  IconPhoto,
  IconTrash,
} from 'twenty-ui/icon';
import { LightIconButton } from 'twenty-ui/components/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledWrapper = styled.div`
  position: relative;
`;

const StyledMenu = styled.div`
  animation: page-menu-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  left: 0;
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  min-width: 220px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  transform-origin: top left;
  z-index: 40;

  @keyframes page-menu-in {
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

const StyledMenuItem = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
  transition: background-color 140ms ease;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  &:disabled {
    color: ${themeCssVariables.font.color.tertiary};
    cursor: default;
  }

  span[data-depth-indent='1'] {
    padding-left: ${themeCssVariables.spacing[3]};
  }
  span[data-depth-indent='2'] {
    padding-left: ${themeCssVariables.spacing[6]};
  }
  span[data-depth-indent='3'] {
    padding-left: ${themeCssVariables.spacing[8]};
  }
  span[data-depth-indent='4'] {
    padding-left: ${themeCssVariables.spacing[10]};
  }

  svg {
    flex: none;
  }
`;

const StyledDangerItem = styled(StyledMenuItem)`
  color: ${themeCssVariables.font.color.danger};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.danger};
  }
`;

const StyledSubMenu = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  margin-top: ${themeCssVariables.spacing[1]};
  padding-top: ${themeCssVariables.spacing[1]};
`;

const StyledSubTitle = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledNotice = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 4px 16px ${themeCssVariables.background.transparent.strong};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  left: 50%;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  position: fixed;
  top: ${themeCssVariables.spacing[4]};
  transform: translateX(-50%);
  z-index: 60;
`;


const StyledMoveSearch = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};

  svg {
    color: ${themeCssVariables.font.color.tertiary};
    flex: none;
  }
`;

const StyledMoveSearchInput = styled.input`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  min-width: 0;
  outline: none;

  &::placeholder {
    color: ${themeCssVariables.font.color.tertiary};
  }
`;

const StyledMenuItemHint = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  margin-left: auto;
  padding-left: ${themeCssVariables.spacing[3]};
  text-align: right;
`;

type PageHeaderMenuProps = {
  pageId: string;
  pageTitle: string;
  isLocked: boolean;
  canAddSubPage?: boolean;
  onAddSubPage?: () => Promise<void>;
  candidateParents: { id: string; label: string; depth: number }[];
  onDuplicate: () => Promise<void>;
  onMove: (parentPageId: string | null) => Promise<void>;
  onExport: (format: 'md' | 'html') => void;
  onToggleLock: () => Promise<void>;
  onDelete: () => Promise<void>;
  onCustomize: () => void;
};

export const PageHeaderMenu = ({
  pageId,
  pageTitle,
  isLocked,
  canAddSubPage = true,
  onAddSubPage,
  candidateParents,
  onDuplicate,
  onMove,
  onExport,
  onToggleLock,
  onDelete,
  onCustomize,
}: PageHeaderMenuProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [menuLeft, setMenuLeft] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const [moveQuery, setMoveQuery] = useState('');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsMoving(false);
        setIsConfirmingDelete(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setIsMoving(false);
        setIsConfirmingDelete(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const close = () => {
    setIsOpen(false);
    setIsMoving(false);
    setMoveQuery('');
    setIsConfirmingDelete(false);
  };

  const openMenu = () => {
    // Align the menu to the left edge of the 720px text column; if it does
    // not fit, shift so it stays fully on screen (never past x=8, never
    // past the right edge minus 8).
    const buttonRect = wrapperRef.current?.getBoundingClientRect();
    if (buttonRect) {
      const columnLeft = Math.max(0, (window.innerWidth - 720) / 2);
      const menuWidth = Math.min(260, window.innerWidth - 16);
      const desired = columnLeft - buttonRect.left;
      const minLeft = 8 - buttonRect.left;
      const maxLeft = window.innerWidth - menuWidth - 8 - buttonRect.left;
      const clamped = Math.min(Math.max(desired, minLeft), maxLeft);
      // Never let the menu start left of the viewport's 8px margin.
      setMenuLeft(Math.max(clamped, minLeft));
    }
    setIsOpen(true);
  };

  const copyUrl = `${window.location.origin}/pages/${pageId}`;
  const candidateList = useMemo(
    () => candidateParents.filter((candidate) => candidate.id !== pageId),
    [candidateParents, pageId],
  );
  const filteredCandidates = useMemo(() => {
    const normalized = moveQuery.trim().toLowerCase();
    if (!normalized) return candidateList;
    return candidateList.filter((candidate) =>
      candidate.label.toLowerCase().includes(normalized),
    );
  }, [candidateList, moveQuery]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(copyUrl);
      setNotice(t`Copied`);
      close();
      return;
    } catch {
      // Fall through to the textarea fallback below.
    }
    const textarea = document.createElement('textarea');
    textarea.value = copyUrl;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    if (copied) {
      setNotice(t`Copied`);
      close();
    } else {
      setNotice(copyUrl);
      close();
    }
  };

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await action();
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <StyledWrapper ref={wrapperRef}>
        <LightIconButton
          size="sm"
          emphasis="subtle"
          aria-label={t`Page actions`}
          aria-expanded={isOpen}
          onClick={() => (isOpen ? close() : openMenu())}
        >
          <IconDotsVertical size={theme.icon.size.md} />
        </LightIconButton>
        {isOpen && (
          <StyledMenu
            role="menu"
            aria-label={t`Page actions`}
            style={{ left: menuLeft }}
          >
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => {
                void run(async () => {
                  await onDuplicate();
                  close();
                });
              }}
            >
              <IconCopy size={theme.icon.size.md} />
              {t`Duplicate page`}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy || !canAddSubPage || !isDefined(onAddSubPage)}
              title={
                canAddSubPage ? undefined : t`Maximum depth of 6 levels reached`
              }
              onClick={() => {
                if (!onAddSubPage) return;
                void run(async () => {
                  await onAddSubPage();
                  close();
                });
              }}
            >
              <IconFile size={theme.icon.size.md} />
              {t`Add sub-page`}
              {!canAddSubPage && (
                <StyledMenuItemHint>
                  {t`Maximum depth of 6 levels reached`}
                </StyledMenuItemHint>
              )}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => setIsMoving((current) => !current)}
              aria-expanded={isMoving}
            >
              <IconLink size={theme.icon.size.md} />
              {t`Move to`}
            </StyledMenuItem>
            {isMoving && (
              <StyledSubMenu>
                <StyledSubTitle>{t`Move to`}</StyledSubTitle>
                <StyledMoveSearch>
                  <IconSearch size={theme.icon.size.md} />
                  <StyledMoveSearchInput
                    value={moveQuery}
                    onChange={(event) => setMoveQuery(event.target.value)}
                    placeholder={t`Search pages`}
                    aria-label={t`Search pages by name`}
                  />
                </StyledMoveSearch>
                <StyledMenuItem
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    void run(async () => {
                      await onMove(null);
                      close();
                    });
                  }}
                >
                  {t`Top level`}
                </StyledMenuItem>
                {filteredCandidates.map((candidate) => (
                  <StyledMenuItem
                    key={candidate.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      void run(async () => {
                        await onMove(candidate.id);
                        close();
                      });
                    }}
                  >
                    <span
                      data-depth-indent={candidate.depth}
                    >
                      {candidate.label}
                    </span>
                  </StyledMenuItem>
                ))}
                {filteredCandidates.length === 0 && (
                  <StyledSubTitle>{t`No other pages`}</StyledSubTitle>
                )}
              </StyledSubMenu>
            )}
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={copyLink}
            >
              <IconLink size={theme.icon.size.md} />
              {t`Copy link`}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => {
                onExport('md');
                close();
              }}
            >
              <IconDownload size={theme.icon.size.md} />
              {t`Export as Markdown`}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => {
                onExport('html');
                close();
              }}
            >
              <IconDownload size={theme.icon.size.md} />
              {t`Export as HTML`}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => {
                void run(async () => {
                  await onToggleLock();
                  close();
                });
              }}
            >
              <IconLock size={theme.icon.size.md} />
              {isLocked ? t`Unlock page` : t`Lock page`}
            </StyledMenuItem>
            <StyledMenuItem
              type="button"
              disabled={isBusy}
              onClick={() => {
                close();
                onCustomize();
              }}
            >
              <IconPhoto size={theme.icon.size.md} />
              {t`Customize page`}
            </StyledMenuItem>
            {!isConfirmingDelete ? (
              <StyledDangerItem
                type="button"
                disabled={isBusy}
                onClick={() => setIsConfirmingDelete(true)}
              >
                <IconTrash size={theme.icon.size.md} />
                {t`Delete page`}
              </StyledDangerItem>
            ) : (
              <StyledSubMenu>
                <StyledSubTitle>
                  {t`Delete “${pageTitle || t`Untitled`}” and its sub-pages?`}
                </StyledSubTitle>
                <StyledDangerItem
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    void run(async () => {
                      await onDelete();
                      close();
                    });
                  }}
                >
                  <IconTrash size={theme.icon.size.md} />
                  {t`Delete page`}
                </StyledDangerItem>
                <StyledMenuItem
                  type="button"
                  disabled={isBusy}
                  onClick={() => setIsConfirmingDelete(false)}
                >
                  {t`Cancel`}
                </StyledMenuItem>
              </StyledSubMenu>
            )}
          </StyledMenu>
        )}
      </StyledWrapper>
      {isDefined(notice) && (
        <StyledNotice role="status" aria-live="polite">
          {notice}
        </StyledNotice>
      )}
    </>
  );
};
