import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getSites } from '../api/analytics';
import { getRequestErrorMessage } from '../api/client';
import { useI18n } from '../i18n/i18nContext';
import type { Site } from '../types/api';
import { SiteContext } from './siteContext';

interface SiteProviderProps {
  children: ReactNode;
}

export function SiteProvider({ children }: SiteProviderProps) {
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [reloadCounter, setReloadCounter] = useState<number>(0);
  const [resolvedCounter, setResolvedCounter] = useState<number>(-1);
  const [failure, setFailure] = useState<unknown>(null);
  const { t } = useI18n();

  useEffect(() => {
    let active = true;

    getSites()
      .then((data) => {
        if (!active) return;
        setSites(data);
        setSelectedSiteId((prev) => {
          if (prev && data.some((site) => site.siteId === prev)) {
            return prev;
          }
          return data[0]?.siteId ?? '';
        });
        setFailure(null);
        setResolvedCounter(reloadCounter);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setFailure(err);
        setResolvedCounter(reloadCounter);
      });

    return () => {
      active = false;
    };
  }, [reloadCounter]);

  const reloadSites = useCallback(() => {
    setFailure(null);
    setReloadCounter((prev) => prev + 1);
  }, []);

  const loading = resolvedCounter !== reloadCounter;
  // Translated at render time so it follows the language toggle.
  const error = failure ? getRequestErrorMessage(failure, t('sites.failed')) : null;

  const selectedSite = useMemo(
    () => sites.find((site) => site.siteId === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  );

  const value = useMemo(
    () => ({
      sites,
      selectedSiteId,
      selectedSite,
      setSelectedSiteId,
      loading,
      error,
      reloadSites,
    }),
    [sites, selectedSiteId, selectedSite, loading, error, reloadSites],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}
