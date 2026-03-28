import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { CustomAvatar } from '../mui/CustomAvatar';
import { CustomBadge } from '../mui/CustomBadge';
import { CustomChip } from '../mui/CustomChip';
import { DirectionalIcon } from '../mui/DirectionalIcon';

// -- Helpers --

const theme = createTheme();
const rtlTheme = createTheme({ direction: 'rtl' });

function MuiWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

function RtlWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={rtlTheme}>{children}</ThemeProvider>;
}

// -- CustomAvatar --

describe('CustomAvatar', () => {
  it('renders without crashing', () => {
    render(<CustomAvatar />, { wrapper: MuiWrapper });

    const avatar = document.querySelector('.MuiAvatar-root');
    expect(avatar).toBeInTheDocument();
  });

  it('forwards ref correctly', () => {
    const ref = createRef<HTMLDivElement>();

    render(<CustomAvatar ref={ref} />, { wrapper: MuiWrapper });

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveClass('MuiAvatar-root');
  });

  it('renders children (initials text)', () => {
    render(<CustomAvatar>AB</CustomAvatar>, { wrapper: MuiWrapper });

    expect(screen.getByText('AB')).toBeInTheDocument();
  });

  it('defaults skin to "filled" when no skin is provided', () => {
    const { container } = render(<CustomAvatar color="primary" />, {
      wrapper: MuiWrapper,
    });

    const avatar = container.querySelector('.MuiAvatar-root') as HTMLElement;
    expect(avatar).toBeInTheDocument();

    // When skin defaults to "filled", the styled component applies
    // backgroundColor: var(--mui-palette-primary-main).
    // Verify the element does not have "light" opacity styles.
    const style = avatar.getAttribute('style') || '';
    expect(style).not.toContain('lightOpacity');
  });

  it('renders with custom size', () => {
    const { container } = render(<CustomAvatar size={64}>XL</CustomAvatar>, {
      wrapper: MuiWrapper,
    });

    const avatar = container.querySelector('.MuiAvatar-root') as HTMLElement;
    expect(avatar).toBeInTheDocument();

    const computedStyle = getComputedStyle(avatar);
    expect(computedStyle.width).toBe('64px');
    expect(computedStyle.height).toBe('64px');
  });
});

// -- CustomBadge --

describe('CustomBadge', () => {
  it('renders without crashing', () => {
    render(
      <CustomBadge badgeContent={0}>
        <span>child</span>
      </CustomBadge>,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByText('child')).toBeInTheDocument();
  });

  it('renders badge content', () => {
    render(
      <CustomBadge badgeContent={5}>
        <span>inbox</span>
      </CustomBadge>,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('accepts tonal as a boolean (not forwarded to DOM)', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <CustomBadge tonal badgeContent={3} color="primary">
        <span>item</span>
      </CustomBadge>,
      { wrapper: MuiWrapper },
    );

    // shouldForwardProp filters "tonal" so it should not appear as a DOM attribute
    // and no React "unknown prop" warning should fire.
    const domWarnings = consoleSpy.mock.calls.filter((call) =>
      String(call[0]).includes('tonal'),
    );
    expect(domWarnings).toHaveLength(0);

    consoleSpy.mockRestore();
  });
});

// -- CustomChip --

describe('CustomChip', () => {
  it('renders without crashing', () => {
    render(<CustomChip label="Status" />, { wrapper: MuiWrapper });

    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('renders label text', () => {
    render(<CustomChip label="Active" />, { wrapper: MuiWrapper });

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('accepts round as a boolean (not forwarded to DOM)', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<CustomChip round label="Rounded" />, { wrapper: MuiWrapper });

    const domWarnings = consoleSpy.mock.calls.filter((call) =>
      String(call[0]).includes('round'),
    );
    expect(domWarnings).toHaveLength(0);

    consoleSpy.mockRestore();
  });
});

// -- DirectionalIcon --

describe('DirectionalIcon', () => {
  it('renders LTR icon when theme direction is LTR', () => {
    render(
      <DirectionalIcon
        ltrIcon={<span data-testid="ltr-icon">LTR</span>}
        rtlIcon={<span data-testid="rtl-icon">RTL</span>}
      />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByTestId('ltr-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('rtl-icon')).not.toBeInTheDocument();
  });

  it('renders RTL icon when theme direction is RTL', () => {
    render(
      <DirectionalIcon
        ltrIcon={<span data-testid="ltr-icon">LTR</span>}
        rtlIcon={<span data-testid="rtl-icon">RTL</span>}
      />,
      { wrapper: RtlWrapper },
    );

    expect(screen.getByTestId('rtl-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('ltr-icon')).not.toBeInTheDocument();
  });

  it('wraps in span when className is provided', () => {
    const { container } = render(
      <DirectionalIcon
        ltrIcon={<span data-testid="ltr-icon">LTR</span>}
        rtlIcon={<span data-testid="rtl-icon">RTL</span>}
        className="icon-wrapper"
      />,
      { wrapper: MuiWrapper },
    );

    const wrapper = container.querySelector('span.icon-wrapper');
    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toContainElement(screen.getByTestId('ltr-icon'));
  });

  it('does not wrap in span when no className is provided', () => {
    const { container } = render(
      <DirectionalIcon
        ltrIcon={<span data-testid="ltr-icon">LTR</span>}
        rtlIcon={<span data-testid="rtl-icon">RTL</span>}
      />,
      { wrapper: MuiWrapper },
    );

    const wrapper = container.querySelector('span.icon-wrapper');
    expect(wrapper).not.toBeInTheDocument();
    expect(screen.getByTestId('ltr-icon')).toBeInTheDocument();
  });
});
