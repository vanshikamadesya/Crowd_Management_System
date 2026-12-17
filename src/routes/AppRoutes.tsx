import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '../auth/ProtectedRoute';
import { AppLayout } from '../components/AppLayout';
import { CrowdEntriesPage } from '../pages/CrowdEntriesPage';
import { LoginPage } from '../pages/LoginPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ROUTES } from './paths';

export function AppRoutes() {
  return (
    <Routes>
      {/* Only for signed-out users */}
      <Route element={<PublicOnlyRoute />}>
        <Route path={ROUTES.login} element={<LoginPage />} />
      </Route>

      {/* Signed-in users, inside the dashboard shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path={ROUTES.overview} element={<OverviewPage />} />
          <Route path={ROUTES.entries} element={<CrowdEntriesPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.overview} replace />} />
    </Routes>
  );
}
