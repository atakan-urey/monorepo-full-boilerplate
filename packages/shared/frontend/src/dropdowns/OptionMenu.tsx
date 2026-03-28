'use client';

import { useRef, useState } from 'react';

import type { ElementType, ReactElement, ReactNode, SyntheticEvent } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import type { DividerProps } from '@mui/material/Divider';
import type { IconButtonProps } from '@mui/material/IconButton';
import type { MenuItemProps } from '@mui/material/MenuItem';
import type { TooltipProps } from '@mui/material/Tooltip';

import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Fade from '@mui/material/Fade';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';

// ── Default icon SVGs ──────────────────────────────────────────────────────

function DotsVerticalIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export type OptionDividerType = {
  divider: boolean;
  dividerProps?: DividerProps;
};

export type OptionMenuItemType = {
  text: ReactNode;
  icon?: ReactNode;
  href?: string;
  menuItemProps?: MenuItemProps;
};

export type OptionType = string | OptionDividerType | OptionMenuItemType;

export interface OptionMenuProps {
  /** Menu items to render */
  options: OptionType[];
  /** Trigger icon element (defaults to vertical dots SVG) */
  icon?: ReactNode;
  /** Tooltip props for the trigger button */
  tooltipProps?: Omit<TooltipProps, 'children'>;
  /** Align menu to the left instead of right */
  leftAlignMenu?: boolean;
  /** Props forwarded to the trigger IconButton */
  iconButtonProps?: IconButtonProps;
  /** Component for rendering links (e.g. Next.js Link) */
  LinkComponent?: ElementType;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Internal wrappers ──────────────────────────────────────────────────────

function IconButtonWrapper(props: {
  tooltipProps?: Omit<TooltipProps, 'children'>;
  children: ReactElement;
}) {
  const { tooltipProps, children } = props;

  if (tooltipProps?.title) {
    return <Tooltip {...tooltipProps}>{children}</Tooltip>;
  }

  return children;
}

function MenuItemWrapper({
  children,
  option,
  LinkComponent,
}: {
  children: ReactNode;
  option: OptionMenuItemType;
  LinkComponent: ElementType;
}) {
  if (option.href) {
    return (
      <Box
        component={LinkComponent}
        href={option.href}
        sx={{
          textDecoration: 'none',
          color: 'inherit',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          px: 4,
          py: 1,
        }}
      >
        {children}
      </Box>
    );
  }

  return <>{children}</>;
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * Generic kebab/action menu dropdown.
 *
 * Renders a trigger button (vertical dots by default) that opens a Popper-based
 * menu supporting string items, dividers, and rich menu items with icons and links.
 */
export function OptionMenu({
  options,
  icon,
  tooltipProps,
  leftAlignMenu,
  iconButtonProps,
  LinkComponent = 'a',
  paperVariant = 'elevation',
  sx,
}: OptionMenuProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleClose = (event: Event | SyntheticEvent) => {
    if (anchorRef.current && anchorRef.current.contains(event.target as HTMLElement)) {
      return;
    }

    setOpen(false);
  };

  const paperClassName = paperVariant === 'outlined' ? 'border shadow-none' : 'shadow-lg';

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      <IconButtonWrapper {...(tooltipProps !== undefined ? { tooltipProps } : {})}>
        <IconButton
          ref={anchorRef}
          size="small"
          onClick={handleToggle}
          aria-label="More options"
          aria-haspopup="menu"
          aria-expanded={open}
          {...iconButtonProps}
        >
          {icon ?? <DotsVerticalIcon />}
        </IconButton>
      </IconButtonWrapper>
      <Popper
        open={open}
        anchorEl={anchorRef.current}
        placement={leftAlignMenu ? 'bottom-start' : 'bottom-end'}
        transition
        disablePortal
        sx={{ zIndex: 1 }}
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps}>
            <Paper className={paperClassName} sx={{ mt: 1 }}>
              <ClickAwayListener onClickAway={handleClose}>
                <MenuList autoFocusItem={open}>
                  {options.map((option, index) => {
                    if (typeof option === 'string') {
                      return (
                        <MenuItem key={index} onClick={handleClose}>
                          {option}
                        </MenuItem>
                      );
                    }

                    if ('divider' in option) {
                      return option.divider ? (
                        <Divider key={index} {...option.dividerProps} />
                      ) : null;
                    }

                    return (
                      <MenuItem
                        key={index}
                        {...option.menuItemProps}
                        {...(option.href ? { sx: { p: 0, ...option.menuItemProps?.sx } } : {})}
                        onClick={(e) => {
                          handleClose(e);

                          if (option.menuItemProps?.onClick) {
                            option.menuItemProps.onClick(e);
                          }
                        }}
                      >
                        <MenuItemWrapper option={option} LinkComponent={LinkComponent}>
                          {option.icon && (
                            <Box component="span" sx={{ display: 'flex', mr: 2 }}>
                              {option.icon}
                            </Box>
                          )}
                          {option.text}
                        </MenuItemWrapper>
                      </MenuItem>
                    );
                  })}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}
