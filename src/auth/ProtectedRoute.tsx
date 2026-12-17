import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './authContext';
import { ROUTES } from '../routes/paths';

export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  }

  return <Outlet />;
}

interface RedirectState {
  from?: { pathname?: string };
}

export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    // Send the user on to the page they asked for before logging in. This runs
    // as soon as login updates the auth state, so it must use the same target.
    const from = (location.state as RedirectState | null)?.from?.pathname;
    return <Navigate to={from || ROUTES.overview} replace />;
  }

  return <Outlet />;
}
