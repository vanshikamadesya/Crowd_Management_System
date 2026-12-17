import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/renderWithProviders';
import type { AlertEvent } from '../types/api';
import { AlertsBell } from './AlertsBell';

function alert(overrides: Partial<AlertEvent>): AlertEvent {
  return {
    ts: Date.parse('2026-12-17T06:12:00Z'), // 10:12 in Dubai
    eventId: 'e1',
    direction: 'entry',
    personId: 'p1',
    personName: 'Ahmad',
    severity: 'high',
    zoneId: 'z1',
    zoneName: 'Zone A',
    siteId: 'site-dxb',
    siteName: 'Dubai Mall',
    ...overrides,
  };
}

describe('AlertsBell', () => {
  it('shows only the selected site’s alerts in the drawer, newest highlighted', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AlertsBell />, {
      live: {
        alerts: [
          alert({ eventId: 'e3', personName: 'Mathew', direction: 'exit', severity: 'medium' }),
          alert({ eventId: 'e2', personName: 'Other Site Person', siteId: 'site-sfo' }),
          alert({ eventId: 'e1', personName: 'Rony', severity: 'low', zoneName: 'Zone b' }),
        ],
      },
    });

    await user.click(screen.getByRole('button', { name: /Alerts/ }));
    const drawer = screen.getByRole('dialog', { name: 'Alerts' });
    const cards = within(drawer).getAllByRole('listitem');

    expect(cards).toHaveLength(2);
    expect(within(drawer).queryByText(/Other Site Person/)).not.toBeInTheDocument();

    expect(cards[0]).toHaveTextContent('Mathew Exited');
    expect(cards[0]).toHaveTextContent('Medium');
    expect(cards[0]).toHaveClass('alert-card-latest');
    expect(cards[0]).toHaveTextContent('December 17 2026');
    expect(cards[0]).toHaveTextContent('10:12');

    expect(cards[1]).toHaveTextContent('Rony Entered');
    expect(cards[1]).toHaveTextContent('Zone b');
    expect(cards[1]).toHaveTextContent('Low');
    expect(cards[1]).not.toHaveClass('alert-card-latest');
  });

  it('shows the unread dot for new alerts of this site only, and clears it after viewing', async () => {
    const user = userEvent.setup();
    const otherSite = alert({ eventId: 'sfo-1', siteId: 'site-sfo' });
    const first = alert({ eventId: 'dxb-1' });
    const second = alert({ eventId: 'dxb-2' });

    const { container, rerenderWith } = renderWithProviders(<AlertsBell />);
    const dot = () => container.querySelector('.alerts-dot');

    rerenderWith(<AlertsBell />, { live: { alerts: [otherSite] } });
    expect(dot()).toBeNull();

    rerenderWith(<AlertsBell />, { live: { alerts: [first, otherSite] } });
    expect(dot()).not.toBeNull();

    await user.click(screen.getByRole('button', { name: /Alerts/ }));
    expect(dot()).toBeNull();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(dot()).toBeNull();

    rerenderWith(<AlertsBell />, { live: { alerts: [second, first, otherSite] } });
    expect(dot()).not.toBeNull();
  });

  it('ignores clock differences between server and browser', async () => {
    const user = userEvent.setup();
    // Server clock 10 minutes behind the browser.
    const behind = (id: string) => alert({ eventId: id, ts: Date.now() - 600_000 });
    const { container, rerenderWith } = renderWithProviders(<AlertsBell />);

    await user.click(screen.getByRole('button', { name: /Alerts/ }));
    await user.click(screen.getByRole('button', { name: 'Close alerts' }));
    rerenderWith(<AlertsBell />, { live: { alerts: [behind('late-1')] } });
    expect(container.querySelector('.alerts-dot')).not.toBeNull();
  });

  it('closes from the ✕ button and from the backdrop', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<AlertsBell />);

    await user.click(screen.getByRole('button', { name: /Alerts/ }));
    expect(screen.getByText('No alerts yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close alerts' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Alerts/ }));
    await user.click(screen.getByRole('dialog'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(container.ownerDocument.querySelector('.alerts-overlay')!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows alerts in Arabic', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AlertsBell />, {
      language: 'ar',
      live: { alerts: [alert({ eventId: 'x', personName: 'Ahmad', severity: 'high' })] },
    });
    await user.click(screen.getByRole('button', { name: 'التنبيهات' }));
    const card = within(screen.getByRole('dialog', { name: 'التنبيهات' })).getByRole('listitem');
    expect(card).toHaveTextContent('دخل Ahmad');
    expect(card).toHaveTextContent('عالي');
    expect(card).toHaveTextContent('ديسمبر');
    expect(card).toHaveTextContent('10:12');
    expect(screen.getByRole('button', { name: 'إغلاق التنبيهات' })).toBeInTheDocument();
  });
});
