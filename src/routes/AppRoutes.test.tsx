import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as analytics from '../api/analytics';
import { loginApi } from '../api/auth';
import { AuthProvider } from '../auth/AuthProvider';
import { saveAuthSession } from '../auth/storage';
import { I18nProvider } from '../i18n/I18nProvider';
import { makeJwt } from '../test/jwt';
import { DUBAI_SITE, SFO_SITE } from '../test/renderWithProviders';
import { AppRoutes } from './AppRoutes';
import { ROUTES } from './paths';

vi.mock('../api/auth', () => ({ loginApi: vi.fn() }));
vi.mock('../api/analytics', () => ({
  getSites: vi.fn(),
  getFootfall: vi.fn(),
  getDwell: vi.fn(),
  getOccupancy: vi.fn(),
  getDemographics: vi.fn(),
  getEntryExit: vi.fn(),
}));
vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), removeAllListeners: vi.fn(), disconnect: vi.fn() }),
}));

function mockAnalytics() {
  vi.mocked(analytics.getSites).mockResolvedValue([DUBAI_SITE, SFO_SITE]);
  vi.mocked(analytics.getFootfall).mockImplementation(async (r) => ({ ...r, footfall: 10 }));
  vi.mocked(analytics.getDwell).mockImplementation(async (r) => ({ ...r, avgDwellMinutes: 5, dwellRecords: 1 }));
  vi.mocked(analytics.getOccupancy).mockImplementation(async (r) => ({ ...r, timezone: 'Asia/Dubai', buckets: [] }));
  vi.mocked(analytics.getDemographics).mockImplementation(async (r) => ({ ...r, timezone: 'Asia/Dubai', buckets: [] }));
  vi.mocked(analytics.getEntryExit).mockImplementation(async (r) => ({
    siteId: r.siteId ?? '',
    totalRecords: 0,
    totalPages: 0,
    pageNumber: 1,
    pageSize: 10,
    records: [],
  }));
}

function renderApp(path: string) {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </I18nProvider>,
  );
}

const validToken = () => makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });

describe('App routes', () => {
  beforeEach(() => {
    mockAnalytics();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends signed-out users to the login page', async () => {
    renderApp(ROUTES.entries);
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
  });

  it('validates the login form', async () => {
    const user = userEvent.setup();
    renderApp(ROUTES.login);
    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter both');
    expect(loginApi).not.toHaveBeenCalled();
  });

  it('shows the error from a failed login', async () => {
    vi.mocked(loginApi).mockRejectedValue(new Error('Invalid credentials'));
    const user = userEvent.setup();
    renderApp(ROUTES.login);
    await user.type(screen.getByLabelText(/Log In/), 'test@test.com');
    await user.type(screen.getByLabelText(/Password/), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  it('logs in, returns to the page that was asked for, navigates and logs out', async () => {
    vi.mocked(loginApi).mockResolvedValue({ token: validToken(), user: { email: 'test@test.com' } });
    const user = userEvent.setup();
    renderApp(ROUTES.entries);

    await user.type(await screen.findByLabelText(/Log In/), '  test@test.com ');
    await user.type(screen.getByLabelText(/Password/), 'secret');
    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(loginApi).toHaveBeenCalledWith({ email: 'test@test.com', password: 'secret' });

    // Lands on Crowd Entries, the page originally requested.
    expect(await screen.findByRole('heading', { name: 'Crowd Entries' })).toBeInTheDocument();
    expect(await screen.findByText('No entries recorded today.')).toBeInTheDocument();
    expect(await screen.findByRole('option', { name: 'Dubai Mall' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Overview' }));
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(localStorage.getItem('cms_auth_token')).toBeNull();
  });

  it('sends signed-in users away from the login page, and unknown URLs to Overview', async () => {
    saveAuthSession(validToken(), { email: 'test@test.com' });
    const { unmount } = renderApp(ROUTES.login);
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    unmount();

    renderApp('/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('shows the login page instead of the dashboard for an already-expired token', async () => {
    saveAuthSession(makeJwt({ exp: Math.floor(Date.now() / 1000) - 10 }), { email: 'test@test.com' });
    renderApp(ROUTES.overview);
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(analytics.getSites).not.toHaveBeenCalled();
  });

  it('logs out automatically when the token expires', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    saveAuthSession(makeJwt({ exp: Math.floor(Date.now() / 1000) + 60 }), { email: 'test@test.com' });
    renderApp(ROUTES.overview);
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(61_000);
    });
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
  });

  it('shows the top bar from the design and toggles the sidebar and language', async () => {
    saveAuthSession(validToken(), { email: 'test@test.com' });
    const user = userEvent.setup();
    const { container } = renderApp(ROUTES.overview);
    await screen.findByRole('heading', { name: 'Overview' });

    const banner = container.querySelector('.topbar') as HTMLElement;
    expect(within(banner).getByText('Crowd Solutions')).toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: 'Alerts' })).toBeInTheDocument();
    expect(within(banner).getByLabelText('test@test.com')).toHaveTextContent('T');

    await user.click(screen.getByRole('button', { name: 'Collapse navigation' }));
    expect(container.querySelector('.sidebar')).toHaveClass('collapsed');
  });

  it('translates the whole dashboard with the ع toggle and back with En', async () => {
    saveAuthSession(validToken(), { email: 'test@test.com' });
    const user = userEvent.setup();
    renderApp(ROUTES.overview);
    await screen.findByRole('heading', { name: 'Overview' });

    await user.click(screen.getByRole('button', { name: 'ع' }));
    expect(screen.getByRole('button', { name: 'ع' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'نظرة عامة' })).toBeInTheDocument();
    expect(screen.getByText('حلول الحشود')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'سجلات الحشود' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تسجيل الخروج' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /اليوم/ })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');

    await user.click(screen.getByRole('link', { name: 'سجلات الحشود' }));
    expect(await screen.findByRole('heading', { name: 'سجلات الحشود' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'En' }));
    expect(screen.getByRole('heading', { name: 'Crowd Entries' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  });

  it('keeps Arabic on the login page after logging out', async () => {
    localStorage.setItem('cms_language', 'ar');
    renderApp(ROUTES.login);
    expect(await screen.findByRole('button', { name: 'دخول' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /نظام إدارة الحشود/ })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('أدخل كلمة المرور')).toBeInTheDocument();
  });
});
