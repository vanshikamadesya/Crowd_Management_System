import { createContext, useContext } from 'react';
import type { AlertEvent, GenderCount } from '../types/api';

export type SocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface SiteLiveState {
  siteOccupancy: number;
  genderCount: GenderCount;
  zoneOccupancy: Record<string, number>;
  updatedAt: number;
}

export interface LiveContextValue {
  status: SocketStatus;
  statusMessage: string | null;
  /** Latest live_occupancy snapshot, keyed by siteId. */
  liveBySite: Record<string, SiteLiveState>;
  /** Most recent alerts across all sites, newest first. */
  alerts: AlertEvent[];
}

export const LiveContext = createContext<LiveContextValue | null>(null);

export function useLive(): LiveContextValue {
  const ctx = useContext(LiveContext);
  if (!ctx) {
    throw new Error('useLive must be used within a LiveProvider');
  }
  return ctx;
}
