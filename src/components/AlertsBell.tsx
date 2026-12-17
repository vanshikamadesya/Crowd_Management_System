import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/i18nContext';
import type { TranslationKey } from '../i18n/translations';
import { useLive } from '../realtime/liveContext';
import { useSites } from './siteContext';

const VISIBLE_ALERTS = 50;

const SEVERITY_KEYS: Record<string, TranslationKey> = {
  high: 'severity.high',
  medium: 'severity.medium',
  low: 'severity.low',
};

/** "March 03 2025" and "10:12" in the site's timezone (month name in the UI language). */
function formatAlertTime(
  ts: number,
  timeZone: string | undefined,
  locale: string,
): { date: string; time: string } {
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).formatToParts(ts);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? '';
    const hour = get('hour') === '24' ? '00' : get('hour');
    return {
      date: `${get('month')} ${get('day')} ${get('year')}`,
      time: `${hour}:${get('minute')}`,
    };
  } catch {
    const d = new Date(ts);
    return { date: d.toDateString(), time: d.toTimeString().slice(0, 5) };
  }
}

export function AlertsBell() {
  const { alerts } = useLive();
  const { t, locale } = useI18n();
  const { selectedSite, selectedSiteId } = useSites();
  const [open, setOpen] = useState(false);
  // Ids of alerts the user has already seen. Tracked by id (not timestamp) so
  // differences between the server's and the browser's clocks don't matter.
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(
    () => new Set(alerts.map((a) => a.eventId)),
  );

  const siteAlerts = useMemo(
    () => alerts.filter((a) => a.siteId === selectedSiteId),
    [alerts, selectedSiteId],
  );

  const hasUnread = !open && siteAlerts.some((a) => !seenIds.has(a.eventId));

  const markSeen = () => {
    setSeenIds((prev) => {
      // Keep ids still in the history (bounded), plus everything this site shows now.
      const current = new Set(alerts.map((a) => a.eventId));
      const next = new Set([...prev].filter((id) => current.has(id)));
      siteAlerts.forEach((a) => next.add(a.eventId));
      return next;
    });
  };

  const openDrawer = () => setOpen(true);

  const closeDrawer = () => {
    setOpen(false);
    markSeen();
  };

  // Latest closeDrawer for the Escape listener, without re-binding it each render.
  const closeDrawerRef = useRef(closeDrawer);
  useEffect(() => {
    closeDrawerRef.current = closeDrawer;
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawerRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="alerts-bell-btn"
        onClick={() => (open ? closeDrawer() : openDrawer())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={hasUnread ? t('alerts.newAvailable') : t('alerts.title')}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {hasUnread && <span className="alerts-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div className="alerts-overlay" onClick={closeDrawer}>
          <aside
            className="alerts-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t('alerts.title')}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="alerts-drawer-header">
              <h2 className="alerts-drawer-title">{t('alerts.title')}</h2>
              <button
                type="button"
                className="alerts-close-btn"
                onClick={closeDrawer}
                aria-label={t('alerts.close')}
                autoFocus
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </header>

            {siteAlerts.length === 0 ? (
              <p className="alerts-empty">{t('alerts.none')}</p>
            ) : (
              <ul className="alerts-list">
                {siteAlerts.slice(0, VISIBLE_ALERTS).map((alert, index) => {
                  const { date, time } = formatAlertTime(alert.ts, selectedSite?.timezone, locale);
                  const severityKey = String(alert.severity ?? '').toLowerCase();
                  const severityLabel = SEVERITY_KEYS[severityKey] ? t(SEVERITY_KEYS[severityKey]) : alert.severity;
                  return (
                    <li
                      key={alert.eventId}
                      className={`alert-card ${index === 0 ? 'alert-card-latest' : ''}`}
                    >
                      <div className="alert-card-time">
                        {date}
                        <span>{time}</span>
                      </div>
                      <div className="alert-card-text">
                        {t(alert.direction === 'exit' ? 'alerts.exited' : 'alerts.entered', {
                          name: alert.personName,
                        })}
                      </div>
                      <div className="alert-card-footer">
                        <span className="alert-card-zone">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {alert.zoneName}
                        </span>
                        {severityLabel && (
                          <span
                            className={`alert-severity alert-severity-${severityKey in SEVERITY_KEYS ? severityKey : 'unknown'}`}
                          >
                            {severityLabel}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
