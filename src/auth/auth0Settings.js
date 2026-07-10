const environment = import.meta.env.VITE_ENVIRONMENT || 'development';

export const auth0Settings = {
  domain:
    environment === 'development'
      ? import.meta.env.VITE_AUTH0_DOMAIN_DEV
      : import.meta.env.VITE_AUTH0_DOMAIN_PROD,
  clientId:
    environment === 'development'
      ? import.meta.env.VITE_AUTH0_CLIENT_ID_DEV
      : import.meta.env.VITE_AUTH0_CLIENT_ID_PROD,
  audience:
    environment === 'development'
      ? import.meta.env.VITE_AUTH0_AUDIENCE_DEV
      : import.meta.env.VITE_AUTH0_AUDIENCE_PROD,
};

export const isAuth0Configured = Boolean(
  auth0Settings.domain && auth0Settings.clientId && auth0Settings.audience
);
