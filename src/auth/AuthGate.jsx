import { useAuth0 } from '@auth0/auth0-react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuth0Configured } from './auth0Settings.js';

function Auth0Gate({ children }) {
  const { isAuthenticated, isLoading } = useAuth0();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <span className="mono-label animate-pulse text-muted-foreground">Restoring session...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ returnTo }} />;
  }

  return children;
}

export default function AuthGate({ children }) {
  if (!isAuth0Configured) return children;
  return <Auth0Gate>{children}</Auth0Gate>;
}
