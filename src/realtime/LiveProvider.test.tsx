import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../auth/authContext';
import type { AlertEvent, LiveOccupancyEvent } from '../types/api';
import { useLive } from './liveContext';
import { LiveProvider } from './LiveProvider';

type Handler = (...args: unknown[]) => void;

const sockets: FakeSocket[] = [];
class FakeSocket {
  handlers = new Map<string, Handler[]>();
  disconnected = false;
  url: string;
  opts: { auth?: { token?: string } };
  constructor(url: string, opts: { auth?: { token?: string } }) {
    this.url = url;
    this.opts = opts;
    sockets.push(this);
  }
  on(event: string, handler: Handler) {
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), handler]);
    return this;
  }
  emit(event: string, ...args: unknown[]) {
    act(() => this.handlers.get(event)?.forEach((h) => h(...args)));
  }
  removeAllListeners() {
    this.handlers.clear();
  }
  disconnect() {
    this.disconnected = true;
  }
}

const { notifyUnauthorizedMock } = vi.hoisted(() => ({ notifyUnauthorizedMock: vi.fn() }));
vi.mock('../api/client', () => ({ notifyUnauthorized: notifyUnauthorizedMock }));

vi.mock('socket.io-client', () => ({
  io: (url: string, opts: { auth?: { token?: string } }) => new FakeSocket(url, opts),
}));

function auth(token: string | null): AuthContextValue {
  return {
    token,
    user: null,
    isAuthenticated: Boolean(token),
    login: async () => {},
    logout: () => {},
  };
}

function Probe() {
  const { status, liveBySite, alerts } = useLive();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="live">{JSON.stringify(liveBySite)}</span>
      <span data-testid="alerts">{alerts.map((a) => a.eventId).join(',')}</span>
    </div>
  );
}

function renderLive(token: string | null) {
  return render(
    <AuthContext.Provider value={auth(token)}>
      <LiveProvider>
        <Probe />
      </LiveProvider>
    </AuthContext.Provider>,
  );
}

const occupancy = (overrides: Partial<LiveOccupancyEvent>): LiveOccupancyEvent => ({
  ts: 1000,
  siteId: 'site-dxb',
  siteOccupancy: 114,
  zoneId: 'z1',
  zoneOccupancy: 46,
  genderCount: { male: 67, female: 47 },
  ...overrides,
});

const alertEvent = (eventId: string): AlertEvent => ({
  ts: 1,
  eventId,
  direction: 'entry',
  personId: 'p',
  personName: 'Robyn',
  severity: 'low',
  zoneId: 'z',
  zoneName: 'Zone',
  siteId: 'site-dxb',
  siteName: 'Dubai Mall',
});

const live = () => JSON.parse(screen.getByTestId('live').textContent ?? '{}');

describe('LiveProvider', () => {
  beforeEach(() => {
    sockets.length = 0;
    notifyUnauthorizedMock.mockReset();
  });

  it('does not connect without a token', () => {
    renderLive(null);
    expect(sockets).toHaveLength(0);
  });

  it('connects with the JWT and tracks connection status', () => {
    renderLive('jwt-1');
    const socket = sockets.at(-1)!;
    expect(socket.opts.auth?.token).toBe('jwt-1');

    socket.emit('connect');
    expect(screen.getByTestId('status')).toHaveTextContent('connected');
    socket.emit('connect_error', new Error('xhr poll error'));
    expect(screen.getByTestId('status')).toHaveTextContent('error');
    expect(notifyUnauthorizedMock).not.toHaveBeenCalled();
  });

  it('ends the session when the server rejects the token', () => {
    renderLive('expired-jwt');
    sockets.at(-1)!.emit('connect_error', new Error('Authentication error'));
    expect(notifyUnauthorizedMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the latest occupancy per site and merges zones', () => {
    renderLive('jwt');
    const socket = sockets.at(-1)!;

    socket.emit('live_occupancy', occupancy({ ts: 1000, zoneId: 'z1', zoneOccupancy: 46 }));
    socket.emit('live_occupancy', occupancy({ ts: 2000, siteOccupancy: 115, zoneId: 'z2', zoneOccupancy: 30 }));
    socket.emit('live_occupancy', occupancy({ ts: 1500, siteOccupancy: 999 })); // out of order: ignored
    socket.emit('live_occupancy', occupancy({ siteId: 'site-sfo', ts: 3000, siteOccupancy: 50 }));

    expect(live()['site-dxb']).toMatchObject({
      siteOccupancy: 115,
      updatedAt: 2000,
      zoneOccupancy: { z1: 46, z2: 30 },
    });
    expect(live()['site-sfo'].siteOccupancy).toBe(50);
  });

  it('collects alerts newest first, without duplicates', () => {
    renderLive('jwt');
    const socket = sockets.at(-1)!;
    socket.emit('alert', alertEvent('a'));
    socket.emit('alert', alertEvent('b'));
    socket.emit('alert', alertEvent('a'));
    expect(screen.getByTestId('alerts')).toHaveTextContent('b,a');
  });

  it('caps the alert history at 200', () => {
    renderLive('jwt');
    const socket = sockets.at(-1)!;
    for (let i = 0; i < 205; i += 1) socket.emit('alert', alertEvent(`e${i}`));
    const ids = screen.getByTestId('alerts').textContent!.split(',');
    expect(ids).toHaveLength(200);
    expect(ids[0]).toBe('e204');
  });

  it('disconnects on unmount and reconnects when the token changes', () => {
    const { rerender, unmount } = renderLive('jwt-1');
    const first = sockets.at(-1)!;

    rerender(
      <AuthContext.Provider value={auth('jwt-2')}>
        <LiveProvider>
          <Probe />
        </LiveProvider>
      </AuthContext.Provider>,
    );
    expect(first.disconnected).toBe(true);
    const second = sockets.at(-1)!;
    expect(second.opts.auth?.token).toBe('jwt-2');

    unmount();
    expect(second.disconnected).toBe(true);
  });
});
