import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { useEffect } from 'react';
import { auth0Settings, isAuth0Configured } from './auth0Settings.js';
import { setupAuth } from '../lib/api.js';

export function NetCordAuthProvider({ children }) {
  if (!isAuth0Configured) return children;

  return (
    <Auth0Provider
      domain={auth0Settings.domain}
      clientId={auth0Settings.clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: auth0Settings.audience,
        scope: 'openid profile email',
      }}
      useRefreshTokens
      cacheLocation="localstorage"
    >
      {children}
    </Auth0Provider>
  );
}

function Auth0Runtime({ children }) {
  const { getAccessTokenSilently, getIdTokenClaims, logout, user, isAuthenticated } = useAuth0();

  setupAuth({
    getAccessTokenSilently: isAuthenticated ? getAccessTokenSilently : null,
    getIdTokenClaims: isAuthenticated ? getIdTokenClaims : null,
    logout,
    user: isAuthenticated ? user : null,
  });

  useEffect(() => {
    setupAuth({
      getAccessTokenSilently: isAuthenticated ? getAccessTokenSilently : null,
      getIdTokenClaims: isAuthenticated ? getIdTokenClaims : null,
      logout,
      user: isAuthenticated ? user : null,
    });
  }, [getAccessTokenSilently, getIdTokenClaims, isAuthenticated, logout, user]);

  return children;
}

export function AuthRuntime({ children }) {
  if (!isAuth0Configured) {
    setupAuth({});
    return children;
  }

  return <Auth0Runtime>{children}</Auth0Runtime>;
}
