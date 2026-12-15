import { PAGE_COVER_IMAGES } from '@/pages/constants/pageCoverImages';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useRef, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledEmptyCover = styled.div`
  box-sizing: border-box;
  height: 1px;
  position: relative;
  width: 100%;
`;

const StyledCover = styled.div`
  box-sizing: border-box;
  height: 200px;
  overflow: hidden;
  position: relative;
  width: 100%;

  @media (max-width: 767px) {
    height: 140px;
  }
`;

const StyledCoverImage = styled.img<{ positionPercent?: number }>`
  height: 100%;
  left: 0;
  object-fit: cover;
  object-position: ${({ positionPercent }) =>
    `center ${positionPercent ?? 50}%`};
  position: absolute;
  top: 0;
  width: 100%;
`;

const StyledActions = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.light};
  display: flex;
  gap: ${themeCssVariables.spacing['0.5']};
  opacity: 0;
  padding: ${themeCssVariables.spacing['0.5']};
  position: absolute;
  right: ${themeCssVariables.spacing[3]};
  top: ${themeCssVariables.spacing[3]};
  transition: opacity 140ms ease;

  ${StyledCover}:hover & {
    opacity: 1;
  }

  @media (max-width: 767px) {
    opacity: 1;
  }
`;

const StyledActionButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }
`;

const StyledPicker = styled.div`
  animation: page-cover-picker-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[3]};
  position: absolute;
  right: ${themeCssVariables.spacing[3]};
  top: calc(100% + ${themeCssVariables.spacing[2]});
  transform-origin: top right;
  width: min(420px, calc(100vw - ${themeCssVariables.spacing[6]}));
  z-index: 30;

  @keyframes page-cover-picker-in {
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

const StyledPickerGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: repeat(2, 1fr);
`;

const StyledThumb = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  overflow: hidden;
  padding: 0;
  transition: opacity 140ms ease;

  &:hover {
    opacity: 0.85;
  }
`;

const StyledThumbImage = styled.img`
  display: block;
  height: 72px;
  object-fit: cover;
  width: 100%;
`;

const StyledUrlRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[3]};
`;

const StyledUrlInput = styled.input`
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  outline: none;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition: border-color 140ms ease;
  width: 100%;

  &:focus-visible {
    border-color: var(--t-color-lime9);
    outline: 2px solid var(--t-color-lime9);
    outline-offset: 2px;
  }

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
  }
`;

type PageCoverProps = {
  coverImageUrl: string | null;
  coverPosition: number | null;
  readonly?: boolean;
  isPickerOpen?: boolean;
  onPickerOpenChange?: (isOpen: boolean) => void;
  onChange: (input: {
    coverImageUrl?: string | null;
    coverPosition?: number | null;
  }) => void;
};

export const PageCover = ({
  coverImageUrl,
  coverPosition,
  readonly = false,
  isPickerOpen: controlledIsPickerOpen,
  onPickerOpenChange,
  onChange,
}: PageCoverProps) => {
  const { t } = useLingui();
  const [internalIsPickerOpen, setInternalIsPickerOpen] = useState(false);
  const isPickerOpen = controlledIsPickerOpen ?? internalIsPickerOpen;
  const setIsPickerOpen = (updater: boolean | ((current: boolean) => boolean)) => {
    const next =
      typeof updater === 'function' ? updater(isPickerOpen) : updater;
    if (onPickerOpenChange) {
      onPickerOpenChange(next);
    }
    setInternalIsPickerOpen(next);
  };
  const [urlValue, setUrlValue] = useState('');
  const coverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPickerOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        coverRef.current &&
        !coverRef.current.contains(event.target as Node)
      ) {
        setIsPickerOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isPickerOpen]);

  const applyUrl = () => {
    const value = urlValue.trim();
    if (!value) return;
    onChange({ coverImageUrl: value, coverPosition: 50 });
    setIsPickerOpen(false);
    setUrlValue('');
  };

  const picker = isPickerOpen && !readonly && (
    <StyledPicker role="dialog" aria-label={t`Change cover`}>
      <StyledPickerGrid>
        {PAGE_COVER_IMAGES.map((src) => (
          <StyledThumb
            key={src}
            type="button"
            aria-label={t`Use this cover image`}
            onClick={() => {
              onChange({ coverImageUrl: src, coverPosition: 50 });
              setIsPickerOpen(false);
            }}
          >
            <StyledThumbImage src={src} alt="" />
          </StyledThumb>
        ))}
      </StyledPickerGrid>
      <StyledUrlRow>
        <StyledUrlInput
          value={urlValue}
          placeholder={t`Paste image URL…`}
          aria-label={t`Cover image URL`}
          onChange={(event) => setUrlValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              applyUrl();
            }
          }}
        />
        <StyledActionButton type="button" onClick={applyUrl}>
          {t`Apply`}
        </StyledActionButton>
      </StyledUrlRow>
    </StyledPicker>
  );

  if (!coverImageUrl) {
    return <StyledEmptyCover ref={coverRef}>{picker}</StyledEmptyCover>;
  }

  return (
    <StyledCover ref={coverRef}>
      <StyledCoverImage
        src={coverImageUrl}
        alt=""
        positionPercent={coverPosition ?? 50}
      />
      {!readonly && (
        <>
          <StyledActions>
            <StyledActionButton
              type="button"
              onClick={() => setIsPickerOpen((current) => !current)}
            >
              {t`Change cover`}
            </StyledActionButton>
            <StyledActionButton
              type="button"
              onClick={() => onChange({ coverImageUrl: null, coverPosition: null })}
            >
              {t`Remove`}
            </StyledActionButton>
          </StyledActions>
          {picker}
        </>
      )}
    </StyledCover>
  );
};
