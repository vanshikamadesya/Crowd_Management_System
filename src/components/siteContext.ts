import { createContext, useContext } from 'react';
import type { Site } from '../types/api';

export interface SiteContextValue {
  sites: Site[];
  selectedSiteId: string;
  selectedSite: Site | null;
  setSelectedSiteId: (siteId: string) => void;
  loading: boolean;
  error: string | null;
  reloadSites: () => void;
}

export const SiteContext = createContext<SiteContextValue | null>(null);

export function useSites(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSites must be used within a SiteProvider');
  }
  return ctx;
}
