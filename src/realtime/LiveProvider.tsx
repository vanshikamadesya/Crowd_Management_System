import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import { notifyUnauthorized } from '../api/client';
import { useAuth } from '../auth/authContext';
import type { AlertEvent, LiveOccupancyEvent } from '../types/api';
import { LiveContext, type SiteLiveState, type SocketStatus } from './liveContext';

const MAX_ALERTS = 200;

const socketUrl =
  import.meta.env.VITE_SOCKET_URL ??
  (import.meta.env.VITE_API_URL ?? '').replace(/\/api\/?$/, '');

interface LiveProviderProps {
  children: ReactNode;
}

export function LiveProvider({ children }: LiveProviderProps) {
  const { token } = useAuth();
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [liveBySite, setLiveBySite] = useState<Record<string, SiteLiveState>>({});
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);

  useEffect(() => {
    if (!token || !socketUrl) return;

    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10000,
    });

    socket.on('connect', () => {
      setStatus('connected');
      setStatusMessage(null);
    });

    socket.on('disconnect', (reason) => {
      setStatus('disconnected');
      setStatusMessage(reason);
    });

    socket.on('connect_error', (err) => {
      setStatus('error');
      setStatusMessage(err.message);
      // The server rejects expired/invalid JWTs; end the session like a REST 401.
      if (/auth|jwt|token|unauthori[sz]ed/i.test(err.message)) {
        notifyUnauthorized();
      }
    });

    socket.on('live_occupancy', (event: LiveOccupancyEvent) => {
      if (!event?.siteId) return;
      setLiveBySite((prev) => {
        const current = prev[event.siteId];
        if (current && current.updatedAt > event.ts) return prev;
        return {
          ...prev,
          [event.siteId]: {
            siteOccupancy: event.siteOccupancy,
            genderCount: event.genderCount ?? current?.genderCount ?? { male: 0, female: 0 },
            zoneOccupancy: {
              ...(current?.zoneOccupancy ?? {}),
              ...(event.zoneId ? { [event.zoneId]: event.zoneOccupancy } : {}),
            },
            updatedAt: event.ts,
          },
        };
      });
    });

    socket.on('alert', (event: AlertEvent) => {
      if (!event?.eventId) return;
      setAlerts((prev) => {
        if (prev.some((a) => a.eventId === event.eventId)) return prev;
        return [event, ...prev].slice(0, MAX_ALERTS);
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token]);

  const value = useMemo(
    () => ({ status, statusMessage, liveBySite, alerts }),
    [status, statusMessage, liveBySite, alerts],
  );

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}
