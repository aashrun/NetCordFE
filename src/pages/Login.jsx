import { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Check } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { Button } from '../components/ui/button.jsx';
import { auth0Settings, isAuth0Configured } from '../auth/auth0Settings.js';

const linDanImage =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Lin_Dan%2C_China_%287758874382%29.jpg/960px-Lin_Dan%2C_China_%287758874382%29.jpg';


function LoginLayout({ loading, onSignIn, onCreateWorkspace }) {
  const checks = [
    'How far you ran, and where you stood',
    'Every rally, ready to watch again',
    'What to work on next, in plain words',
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

        <img src="/NetCord-Logo.png" alt="NetCord" className="absolute left-8 top-8 h-24 w-auto object-contain" />

        <div className="absolute bottom-10 left-8 max-w-md pr-8 text-white drop-shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
          <h1 className="display-title text-balance text-5xl leading-[1.04] xl:text-6xl">
            Your match, in a report you can read in a minute.
          </h1>
          <div className="mt-6 flex flex-col gap-3">
            {checks.map((item) => (
              <div key={item} className="flex items-center gap-3 text-[17px] font-semibold text-white/90">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-foreground">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item}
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
          <Logo className="h-16 w-auto" />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-md">
            <h1 className="display-title text-5xl text-foreground">Welcome</h1>
            <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
              Film a singles match, add the video, read your report.
            </p>

            <Button type="button" size="xl" className="mt-8 h-14 w-full text-lg" disabled={loading} onClick={onSignIn}>
              {loading ? 'One moment …' : 'Sign in'}
            </Button>
            <Button type="button" variant="outline" size="xl" className="mt-3 h-14 w-full border-2 text-lg" disabled={loading} onClick={onCreateWorkspace}>
              I am new here
            </Button>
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
