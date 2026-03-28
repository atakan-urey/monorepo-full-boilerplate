import type { ReactNode } from 'react';

import Zoom from '@mui/material/Zoom';
import { styled } from '@mui/material/styles';
import useScrollTrigger from '@mui/material/useScrollTrigger';

export interface ScrollToTopProps {
  children: ReactNode;
  className?: string;
  threshold?: number;
  right?: number;
  bottom?: number;
}

const ScrollToTopStyled = styled('div')<{ right?: number; bottom?: number }>(({ theme, right, bottom }) => ({
  zIndex: 'var(--mui-zIndex-fab)' as unknown as number,
  position: 'fixed',
  insetInlineEnd: theme.spacing(right ?? 10),
  insetBlockEnd: theme.spacing(bottom ?? 14),
}));

export function ScrollToTop({ children, className, threshold = 400, right, bottom }: ScrollToTopProps) {
  const trigger = useScrollTrigger({
    threshold,
    disableHysteresis: true,
  });

  const handleClick = () => {
    document.querySelector('body')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <Zoom in={trigger}>
      <ScrollToTopStyled
        className={className}
        onClick={handleClick}
        role="presentation"
        {...(right !== undefined ? { right } : {})}
        {...(bottom !== undefined ? { bottom } : {})}
      >
        {children}
      </ScrollToTopStyled>
    </Zoom>
  );
}
