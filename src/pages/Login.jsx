import { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Activity, Check, Shield, Timer } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button.jsx';
import { auth0Settings, isAuth0Configured } from '../auth/auth0Settings.js';

const linDanImage =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Lin_Dan%2C_China_%287758874382%29.jpg/960px-Lin_Dan%2C_China_%287758874382%29.jpg';

function BrandMark() {
  return (
    <img
      src="/NetCord-Logo.png"
      alt="NetCord"
      className="h-20 w-[270px] max-w-[68vw] object-contain sm:h-24 sm:w-[300px]"
    />
  );
}

function LoginLayout({ loading, onSignIn, onCreateWorkspace }) {
  const checks = [
    { icon: Activity, text: 'Singles movement metrics by court zone' },
    { icon: Timer, text: 'Progress history for players and academies' },
    { icon: Shield, text: 'Hosted authentication through Auth0' },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <section className="relative hidden w-[44%] overflow-hidden bg-black lg:block">
        <img
          src={linDanImage}
          alt="Lin Dan in position on a badminton court"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: 'center center' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/15 to-black/82" />
        <div className="absolute inset-y-0 left-0 w-1.5 bg-brand" />
        <div className="absolute inset-x-10 top-24 h-px bg-white/22" />
        <div className="absolute right-20 top-24 h-[42%] w-px bg-white/18" />
        <div className="absolute bottom-28 left-10 right-20 h-px bg-brand/80" />

        <div className="absolute left-8 top-8 text-white drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
          <BrandMark />
        </div>

        <div className="absolute bottom-10 left-8 max-w-md pr-8 text-white drop-shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
          <p className="mono-label text-brand">match intelligence for badminton singles</p>
          <h1 className="display-title mt-3 text-6xl leading-none">
            See the court the way champions recover.
          </h1>
          <div className="mt-6 flex flex-col gap-3">
            {checks.map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-sm font-semibold text-white/86">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-foreground">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item.text}
              </div>
            ))}
          </div>
          <p className="mt-8 text-[11px] text-white/56">
            Photo: Lin Dan by Antony Stanley, Wikimedia Commons, CC BY-SA 2.0.
          </p>
        </div>
      </section>

      <section className="flex flex-1 flex-col">
        <div className="px-6 py-5 lg:hidden">
          <BrandMark />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-md">
            <p className="mono-label mb-3 text-brand">film room access</p>
            <h1 className="display-title text-5xl text-foreground">Welcome back</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Sign in to upload singles match videos, track player coverage, and document progress over time.
            </p>

            <Button type="button" size="lg" className="mt-8 h-12 w-full rounded-full" disabled={loading} onClick={onSignIn}>
              {loading ? 'Opening Auth0...' : 'Sign in with Auth0'}
            </Button>

            <p className="mt-8 text-center text-sm text-muted-foreground">
              New to NetCord?{' '}
              <button
                type="button"
                className="font-semibold text-brand hover:underline"
                disabled={loading}
                onClick={onCreateWorkspace}
              >
                Create your workspace
              </button>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Auth0Login() {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0();
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  const returnTo = location.state?.returnTo || '/';

  if (isAuthenticated) return <Navigate to={returnTo} replace />;

  const signIn = async (screenHint) => {
    setBusy(true);
    await loginWithRedirect({
      appState: { returnTo: screenHint === 'signup' ? '/onboarding' : returnTo },
      authorizationParams: {
        audience: auth0Settings.audience,
        screen_hint: screenHint,
      },
    });
  };

  return (
    <LoginLayout
      loading={isLoading || busy}
      onSignIn={() => signIn(undefined)}
      onCreateWorkspace={() => signIn('signup')}
    />
  );
}

function DevLogin() {
  const navigate = useNavigate();
  return (
    <LoginLayout
      onSignIn={() => navigate('/')}
      onCreateWorkspace={() => navigate('/onboarding')}
    />
  );
}

export default function Login() {
  return isAuth0Configured ? <Auth0Login /> : <DevLogin />;
}
