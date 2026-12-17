import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { useI18n } from '../i18n/i18nContext';
import { LiveProvider } from '../realtime/LiveProvider';
import { AlertsBell } from './AlertsBell';
import { DateFilterProvider } from './DateFilterProvider';
import { KloudspotLogo, MeshPatternSvg } from './KloudspotLogo';
import { SiteProvider } from './SiteProvider';
import { useSites } from './siteContext';
import { ROUTES } from '../routes/paths';

function AppShellContent() {
  const { logout, user } = useAuth();
  const { sites, selectedSiteId, setSelectedSiteId, loading: sitesLoading } = useSites();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { language, setLanguage, t } = useI18n();

  const closeSidebar = () => setSidebarOpen(false);
  const userInitial = (user?.name ?? user?.email ?? 'U').charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <aside
        className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}
      >
        <MeshPatternSvg className="sidebar-pattern" />

        <div className="sidebar-top">
          <div className="sidebar-brand-row">
            <span className="sidebar-logo">
              <KloudspotLogo />
            </span>
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => {
                if (sidebarOpen) {
                  closeSidebar();
                } else {
                  setSidebarCollapsed((c) => !c);
                }
              }}
              aria-label={sidebarCollapsed ? t('nav.expand') : t('nav.collapse')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
          </div>

          <nav className="sidebar-nav" aria-label={t('nav.main')}>
            <NavLink
              to={ROUTES.overview}
              end
              onClick={closeSidebar}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5" />
                <path d="M5 9.5V20h14V9.5" />
                <path d="M9 20v-6h6v6" />
              </svg>
              <span>{t('nav.overview')}</span>
            </NavLink>

            <NavLink
              to={ROUTES.entries}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>{t('nav.crowdEntries')}</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={logout}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-trigger"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={t('nav.toggleMenu')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <span className="topbar-solution-title">{t('topbar.title')}</span>
            <span className="topbar-divider" aria-hidden="true" />

            <label className="site-select-wrap" aria-label={t('topbar.selectSite')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <select
                className="site-select"
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                disabled={sitesLoading || sites.length === 0}
              >
                {sitesLoading ? (
                  <option value="">{t('topbar.loadingSites')}</option>
                ) : sites.length === 0 ? (
                  <option value="">{t('topbar.noSites')}</option>
                ) : (
                  sites.map((site) => (
                    <option key={site.siteId} value={site.siteId}>
                      {site.name}
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          <div className="topbar-right">
            <div className="lang-toggle" role="group" aria-label={t('topbar.language')}>
              <button
                type="button"
                className={language === 'en' ? 'active' : ''}
                aria-pressed={language === 'en'}
                onClick={() => setLanguage('en')}
              >
                En
              </button>
              <button
                type="button"
                className={language === 'ar' ? 'active' : ''}
                aria-pressed={language === 'ar'}
                onClick={() => setLanguage('ar')}
                lang="ar"
              >
                ع
              </button>
            </div>
            <AlertsBell />
            <span
              className="user-avatar"
              title={user?.email}
              aria-label={user?.email ?? t('topbar.user')}
            >
              {userInitial}
            </span>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  return (
    <SiteProvider>
      <LiveProvider>
        <DateFilterProvider>
          <AppShellContent />
        </DateFilterProvider>
      </LiveProvider>
    </SiteProvider>
  );
}
