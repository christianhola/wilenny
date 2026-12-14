import { styled } from '@linaria/react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconArrowLeft, IconSearch, IconUser } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { MOBILE_NAVIGATION_BAR_PADDING } from '@/navigation/constants/MobileNavigationBarPadding';
import { useOpenRecordsSearchPageInSidePanel } from '@/side-panel/hooks/useOpenRecordsSearchPageInSidePanel';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';

const SEARCH_BAR_CLOSED_WIDTH = 100;

const SEARCH_BAR_SPRING = {
  type: 'spring' as const,
  duration: 0.25,
  bounce: 0.08,
};

const StyledSearchBarContainer = styled.div`
  display: flex;
  justify-content: flex-end;
  left: 0;
  padding: ${MOBILE_NAVIGATION_BAR_PADDING};
  padding-top: calc(
    ${MOBILE_NAVIGATION_BAR_PADDING} + env(safe-area-inset-top, 0px)
  );
  pointer-events: none;
  position: absolute;
  right: 0;
  top: 0;
  z-index: ${RootStackingContextZIndices.MobileNavigationBar};

  @media print {
    display: none;
  }
`;

const StyledSearchBar = styled(motion.div)`
  max-width: 100%;
  overflow: hidden;
  pointer-events: auto;
`;

const StyledSearchBarCard = styled.div`
  align-items: center;
  backdrop-filter: ${themeCssVariables.blur.strong};
  background: ${themeCssVariables.background.transparent.primary};
  border: 1px solid ${themeCssVariables.border.color.transparentStrong};
  border-radius: ${themeCssVariables.border.radius.pill};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  height: calc(
    ${themeCssVariables.spacing[10]} + 2 * ${themeCssVariables.spacing[1]} + 2px
  );
  padding: ${themeCssVariables.spacing[1]};
`;

const StyledSearchInput = styled.input`
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  min-width: 0;
  outline: none;
  padding: 0 ${themeCssVariables.spacing[2]};

  &::placeholder {
    color: ${themeCssVariables.font.color.tertiary};
  }
`;

export const MobileSearchBar = () => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { openRecordsSearchPage } = useOpenRecordsSearchPageInSidePanel();

  const [isOpen, setIsOpen] = useState(false);
  const [expandedWidth, setExpandedWidth] = useState(SEARCH_BAR_CLOSED_WIDTH);
  const [searchValue, setSearchValue] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const updateWidth = () => setExpandedWidth(container.clientWidth);

    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);

    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  const closeSearchBar = () => {
    setIsOpen(false);
    setSearchValue('');
  };

  const handleSubmit = () => {
    if (searchValue.trim().length === 0) {
      return;
    }

    closeSearchBar();
    openRecordsSearchPage();
  };

  return (
    <StyledSearchBarContainer ref={containerRef}>
      <StyledSearchBar
        initial={false}
        animate={{ width: isOpen ? expandedWidth : SEARCH_BAR_CLOSED_WIDTH }}
        transition={
          prefersReducedMotion ? { duration: 0 } : SEARCH_BAR_SPRING
        }
      >
        <StyledSearchBarCard>
          {isOpen ? (
            <>
              <IconButton
                variant="ghost"
                shape="round"
                aria-label="Close search"
                onClick={closeSearchBar}
              >
                <IconArrowLeft size={20} aria-hidden />
              </IconButton>
              <StyledSearchInput
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                aria-label="Search"
                placeholder="Search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    handleSubmit();
                  }

                  if (event.key === 'Escape') {
                    closeSearchBar();
                  }
                }}
              />
            </>
          ) : (
            <>
              <IconButton
                variant="ghost"
                shape="round"
                aria-label="Profile"
                onClick={() =>
                  navigate(getSettingsPath(SettingsPath.ProfilePage))
                }
              >
                <IconUser size={20} aria-hidden />
              </IconButton>
              <IconButton
                variant="ghost"
                shape="round"
                aria-label="Open search"
                aria-expanded={false}
                onClick={() => setIsOpen(true)}
              >
                <IconSearch size={20} aria-hidden />
              </IconButton>
            </>
          )}
        </StyledSearchBarCard>
      </StyledSearchBar>
    </StyledSearchBarContainer>
  );
};
