import { PAGE_ICON_EMOJIS } from '@/pages/constants/pageBlockTypes';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useRef, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPicker = styled.div`
  position: relative;
`;

const StyledIconButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  display: flex;
  font-size: 56px;
  height: 78px;
  justify-content: center;
  line-height: 1;
  margin-left: -8px;
  transition: background-color 140ms ease;
  width: 78px;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledAddButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.secondary};
  }
`;

const StyledGrid = styled.div`
  animation: page-icon-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.strong};
  display: grid;
  gap: ${themeCssVariables.spacing['0.5']};
  grid-template-columns: repeat(6, ${themeCssVariables.spacing[8]});
  left: 0;
  padding: ${themeCssVariables.spacing[2]};
  position: absolute;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  transform-origin: top left;
  z-index: 20;

  @keyframes page-icon-in {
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

const StyledEmojiButton = styled.button<{ isSelected: boolean }>`
  align-items: center;
  background-color: ${({ isSelected }) =>
    isSelected
      ? themeCssVariables.background.transparent.light
      : 'transparent'};
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  display: flex;
  font-size: ${themeCssVariables.font.size.xl};
  height: ${themeCssVariables.spacing[8]};
  justify-content: center;
  line-height: 1;
  transition: background-color 140ms ease;
  width: ${themeCssVariables.spacing[8]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledRemoveButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  grid-column: 1 / -1;
  justify-content: flex-start;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.secondary};
  }
`;

type PageIconPickerProps = {
  icon: string | null;
  onChange: (icon: string | null) => void;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
};

export const PageIconPicker = ({ icon, onChange, isOpen: controlledIsOpen, onOpenChange }: PageIconPickerProps) => {
  const { t } = useLingui();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? internalIsOpen;
  const setIsOpen = (updater: boolean | ((current: boolean) => boolean)) => {
    const next = typeof updater === 'function' ? updater(isOpen) : updater;
    if (onOpenChange) {
      onOpenChange(next);
    }
    setInternalIsOpen(next);
  };
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelect = (emoji: string) => {
    onChange(icon === emoji ? null : emoji);
    setIsOpen(false);
  };

  const handleRemove = () => {
    onChange(null);
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  return (
    <StyledPicker ref={containerRef}>
      {icon ? (
        <StyledIconButton
          type="button"
          aria-label={t`Change page icon`}
          onClick={() => setIsOpen((current) => !current)}
        >
          {icon}
        </StyledIconButton>
      ) : (
        <StyledAddButton
          type="button"
          onClick={() => setIsOpen((current) => !current)}
        >
          <span aria-hidden>+</span>
          {t`Add icon`}
        </StyledAddButton>
      )}
      {isOpen && (
        <StyledGrid role="listbox" aria-label={t`Page icons`}>
          <StyledRemoveButton type="button" onClick={handleRemove}>
            {t`Remove icon`}
          </StyledRemoveButton>
          {PAGE_ICON_EMOJIS.map((emoji) => (
            <StyledEmojiButton
              key={emoji}
              type="button"
              role="option"
              aria-selected={icon === emoji}
              isSelected={icon === emoji}
              onClick={() => handleSelect(emoji)}
            >
              {emoji}
            </StyledEmojiButton>
          ))}
        </StyledGrid>
      )}
    </StyledPicker>
  );
};
