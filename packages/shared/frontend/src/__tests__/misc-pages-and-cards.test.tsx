import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { NotFoundPage } from '../misc-pages/NotFoundPage';
import { ComingSoonPage } from '../misc-pages/ComingSoonPage';
import { CardStatHorizontal } from '../card-statistics/CardStatHorizontal';

// -- Helpers --

const theme = createTheme();

function MuiWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

// -- NotFoundPage --

describe('NotFoundPage', () => {
  it('renders with default props', () => {
    render(<NotFoundPage />, { wrapper: MuiWrapper });

    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    expect(
      screen.getByText("We couldn't find the page you are looking for."),
    ).toBeInTheDocument();
    expect(screen.getByText('Back To Home')).toBeInTheDocument();
  });

  it('renders with custom props', () => {
    render(
      <NotFoundPage
        title="404 - Sayfa Bulunamadi"
        description="Aradiginiz sayfa mevcut degil."
        actionText="Ana Sayfaya Don"
      />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByText('404 - Sayfa Bulunamadi')).toBeInTheDocument();
    expect(screen.getByText('Aradiginiz sayfa mevcut degil.')).toBeInTheDocument();
    expect(screen.getByText('Ana Sayfaya Don')).toBeInTheDocument();
  });

  it('calls onGoHome when button is clicked', async () => {
    const user = userEvent.setup();
    const handleGoHome = vi.fn();

    render(<NotFoundPage onGoHome={handleGoHome} />, { wrapper: MuiWrapper });

    await user.click(screen.getByText('Back To Home'));

    expect(handleGoHome).toHaveBeenCalledOnce();
  });

  it('renders illustration when provided', () => {
    render(
      <NotFoundPage illustration={<img alt="not-found-illustration" src="/404.svg" />} />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByAltText('not-found-illustration')).toBeInTheDocument();
  });

  it('renders link to homeUrl when onGoHome is not provided', () => {
    render(<NotFoundPage homeUrl="/dashboard" />, { wrapper: MuiWrapper });

    const button = screen.getByText('Back To Home');
    const link = button.closest('a');

    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/dashboard');
  });
});

// -- ComingSoonPage --

describe('ComingSoonPage', () => {
  it('renders with default title and subtitle', () => {
    render(<ComingSoonPage />, { wrapper: MuiWrapper });

    expect(screen.getByText('We are launching soon')).toBeInTheDocument();
    expect(
      screen.getByText(
        "Our website is opening soon. Please register to get notified when it's ready!",
      ),
    ).toBeInTheDocument();
  });

  it('renders with custom title and subtitle', () => {
    render(
      <ComingSoonPage title="Yakinda Geliyoruz" subtitle="Haberdar olmak icin kayit olun." />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByText('Yakinda Geliyoruz')).toBeInTheDocument();
    expect(screen.getByText('Haberdar olmak icin kayit olun.')).toBeInTheDocument();
  });

  it('renders illustration when provided', () => {
    render(
      <ComingSoonPage illustration={<img alt="coming-soon-illustration" src="/soon.svg" />} />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByAltText('coming-soon-illustration')).toBeInTheDocument();
  });

  it('renders email form when onSubmit is provided', () => {
    const handleSubmit = vi.fn();

    render(<ComingSoonPage onSubmit={handleSubmit} />, { wrapper: MuiWrapper });

    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Notify')).toBeInTheDocument();
  });

  it('does not render email form when onSubmit is not provided', () => {
    render(<ComingSoonPage />, { wrapper: MuiWrapper });

    expect(screen.queryByPlaceholderText('Enter your email')).not.toBeInTheDocument();
  });

  it('calls onSubmit with trimmed email when form is submitted', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(<ComingSoonPage onSubmit={handleSubmit} />, { wrapper: MuiWrapper });

    const emailInput = screen.getByPlaceholderText('Enter your email');
    await user.type(emailInput, '  test@example.com  ');
    await user.click(screen.getByText('Notify'));

    expect(handleSubmit).toHaveBeenCalledOnce();
    expect(handleSubmit).toHaveBeenCalledWith('test@example.com');
  });

  it('does not call onSubmit when email is empty', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(<ComingSoonPage onSubmit={handleSubmit} />, { wrapper: MuiWrapper });

    await user.click(screen.getByText('Notify'));

    expect(handleSubmit).not.toHaveBeenCalled();
  });
});

// -- CardStatHorizontal --

describe('CardStatHorizontal', () => {
  it('renders title and stats text', () => {
    render(<CardStatHorizontal title="Total Users" stats="1,234" />, {
      wrapper: MuiWrapper,
    });

    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('1,234')).toBeInTheDocument();
  });

  it('renders icon in avatar when provided', () => {
    render(
      <CardStatHorizontal
        title="Revenue"
        stats="$5,000"
        icon={<span data-testid="stat-icon">IC</span>}
      />,
      { wrapper: MuiWrapper },
    );

    expect(screen.getByTestId('stat-icon')).toBeInTheDocument();
  });

  it('does not render avatar when icon is not provided', () => {
    const { container } = render(
      <CardStatHorizontal title="Sessions" stats="450" />,
      { wrapper: MuiWrapper },
    );

    const avatar = container.querySelector('.MuiAvatar-root');
    expect(avatar).not.toBeInTheDocument();
  });

  it('renders with custom title and stats', () => {
    render(<CardStatHorizontal title="Aktif Kullanicilar" stats="987" />, {
      wrapper: MuiWrapper,
    });

    expect(screen.getByText('Aktif Kullanicilar')).toBeInTheDocument();
    expect(screen.getByText('987')).toBeInTheDocument();
  });
});
