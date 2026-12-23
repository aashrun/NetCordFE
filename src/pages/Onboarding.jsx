import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Plus, User, Users, X } from 'lucide-react';
import LogoutButton from '../auth/LogoutButton.jsx';
import { isAuth0Configured } from '../auth/auth0Settings.js';
import { ThemeToggle } from '../components/theme/ThemeToggle.jsx';
import Logo from '../components/Logo.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import StepFrame, { Choice } from '../components/StepFrame.jsx';
import CourtView, { VIEWS } from '../components/court/CourtView.jsx';
import { COURT_L, COURT_W, CourtLines, LINES, NET_Y, NetLine } from '../components/court/CourtLines.jsx';
import { submitOnboarding } from '../lib/api.js';
import { firstName } from '../lib/words.js';
import { useAccount } from '../lib/account.jsx';

// The court gets painted while you answer, and your name goes on the floor.
function PaintedCourt({ painted, name, players }) {
  const text = (firstName(name) || '').toUpperCase().slice(0, 12);
  const fit = Math.min(1.9, (COURT_W - 1.5) / Math.max(1, text.length * 0.72));
  return (
    <svg viewBox={`-0.9 -0.9 ${COURT_W + 1.8} ${COURT_L + 1.8}`} className="h-full w-auto max-w-full" aria-hidden="true">
      <CourtLines painted={painted} animate opacity={0.85} width={0.06} />
      {painted === LINES.length && <g className="rise"><NetLine /></g>}
      {text && (
        <text
          x={COURT_W / 2} y={NET_Y + 4.35 + fit * 0.34} textAnchor="middle" fontSize={fit} fontWeight="700"
          style={{ fontFamily: 'Sora, sans-serif', letterSpacing: '-0.03em' }} fill="hsl(var(--you))"
        >
          {text}
        </text>
      )}
      {players.map((p, i) => (
        <circle key={i} className="pop" cx={1.1 + (i % 4) * 1.3} cy={1.6 + Math.floor(i / 4) * 1.25} r="0.42" fill="hsl(var(--them))" />
      ))}
    </svg>
  );
}

export default function Onboarding() {
  const { account, refresh } = useAccount();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [type, setType] = useState(null);
  const [name, setName] = useState('');
  const [roster, setRoster] = useState(['']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const made = useRef(false);                     // the account was made just now, on this page

  if (account && !made.current) return <Navigate to="/" replace />;

  const academy = type === 'academy';
  const names = roster.map((n) => n.trim()).filter(Boolean);

  const finish = async (handedness) => {
    setBusy(true);
    setError(null);
    try {
      made.current = true;
      await submitOnboarding({
        type, name: name.trim(),
        ...(academy ? { players: names.map((n) => ({ name: n })) } : { handedness: handedness || undefined }),
      });
      await refresh();
      setStep(4);
    } catch (e) {
      made.current = false;
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const painted = [4, name.trim() ? 8 : 6, 10, LINES.length][step - 1];

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
      <main className="flex min-h-screen flex-col px-6 pb-10 pt-6 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo className="h-14 w-auto sm:h-16" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {isAuth0Configured && <LogoutButton variant="ghost" className="text-muted-foreground">Log out</LogoutButton>}
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-10">
          {step === 1 && (
            <StepFrame step={1} steps={4} title="Who will use NetCord?">
              <div className="grid gap-3">
                <Choice icon={User} title="Just me" text="I play singles and want to see how I do." selected={type === 'individual'} onClick={() => { setType('individual'); setStep(2); }} />
                <Choice icon={Users} title="My players" text="I coach, or I run an academy." selected={type === 'academy'} onClick={() => { setType('academy'); setStep(2); }} />
              </div>
            </StepFrame>
          )}

          {step === 2 && (
            <StepFrame step={2} steps={4} onBack={() => setStep(1)} title={academy ? 'What is your academy called?' : 'What is your name?'} sub={academy ? 'Or your own name, if you coach on your own.' : 'It goes on your reports.'}>
              <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) setStep(3); }}>
                <Input
                  autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60}
                  aria-label={academy ? 'Name of the academy' : 'Your name'} autoComplete={academy ? 'organization' : 'name'}
                  className="h-16 rounded-xl px-5 text-2xl font-semibold"
                />
                <Button type="submit" size="xl" className="mt-5 px-10" disabled={!name.trim()}>Continue</Button>
              </form>
            </StepFrame>
          )}

          {step === 3 && !academy && (
            <StepFrame step={3} steps={4} onBack={() => setStep(2)} title={`Which hand do you play with, ${firstName(name)}?`} sub="It tells us which side is your backhand.">
              <div className="grid grid-cols-2 gap-3">
                {['left', 'right'].map((hand) => (
                  <button
                    key={hand} type="button" disabled={busy} onClick={() => finish(hand)}
                    className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border bg-background px-4 py-8 text-xl font-bold capitalize text-foreground transition-colors hover:border-brand-ink disabled:opacity-60"
                  >
                    <svg viewBox="-1.5 -1.5 3 3" className={`h-20 w-20 ${hand === 'left' ? '-scale-x-100' : ''}`} aria-hidden="true">
                      <g transform="rotate(35)" fill="none" stroke="hsl(var(--foreground))" className="transition-colors group-hover:stroke-[hsl(var(--brand-ink))]">
                        <ellipse cx="0" cy="-0.66" rx="0.5" ry="0.64" strokeWidth="0.1" />
                        <path d="M-0.25,-1.18 V-0.13 M0,-1.28 V-0.04 M0.25,-1.18 V-0.13 M-0.46,-0.92 H0.46 M-0.5,-0.66 H0.5 M-0.46,-0.4 H0.46" strokeWidth="0.03" />
                        <path d="M0,-0.02 V0.62" strokeWidth="0.09" />
                        <path d="M0,0.62 V1.28" strokeWidth="0.2" strokeLinecap="round" />
                      </g>
                    </svg>
                    {hand}
                  </button>
                ))}
              </div>
              <Button variant="ghost" className="mt-4 h-11 rounded-full px-4 text-muted-foreground" disabled={busy} onClick={() => finish(null)}>Skip this</Button>
              {error && <p className="mt-3 text-[15px] text-danger" role="alert">{error}</p>}
            </StepFrame>
          )}

          {step === 3 && academy && (
            <StepFrame step={3} steps={4} onBack={() => setStep(2)} title="Who are your players?" sub="Start with one or two. You can always add more.">
              <form onSubmit={(e) => { e.preventDefault(); if (names.length) finish(null); }}>
                <div className="grid gap-2.5">
                  {roster.map((n, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        autoFocus={i === roster.length - 1} value={n} maxLength={60} placeholder={`Player ${i + 1}`} aria-label={`Name of player ${i + 1}`}
                        onChange={(e) => setRoster(roster.map((v, k) => (k === i ? e.target.value : v)))}
                        onKeyDown={(e) => { if (e.key === 'Enter' && n.trim() && i === roster.length - 1) { e.preventDefault(); setRoster([...roster, '']); } }}
                        className="h-14 rounded-xl px-5 text-xl font-semibold"
                      />
                      {roster.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label={`Remove player ${i + 1}`} onClick={() => setRoster(roster.filter((_, k) => k !== i))}><X /></Button>
                      )}
                    </div>
                  ))}
                </div>
                <Button type="button" variant="ghost" className="mt-2 h-11 rounded-full px-4" onClick={() => setRoster([...roster, ''])}><Plus /> Another player</Button>
                <div className="mt-4"><Button type="submit" size="xl" className="px-10" disabled={!names.length || busy}>{busy ? 'One moment …' : 'Continue'}</Button></div>
                {error && <p className="mt-3 text-[15px] text-danger" role="alert">{error}</p>}
              </form>
            </StepFrame>
          )}

          {step === 4 && (
            <StepFrame step={4} steps={4} title={academy ? 'Your court is ready.' : `Your court is ready, ${firstName(name)}.`} sub="Now film a singles match. One thing matters most: put the camera high, behind the court, with all four corners in the picture.">
              <div className="overflow-hidden rounded-2xl border-2 border-brand-ink">
                <CourtView {...VIEWS.best} w={640} h={330} className="block w-full" label="A good picture: high, behind the court, all four corners visible" />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button size="xl" onClick={() => navigate('/matches/new')}>Add my first match</Button>
                <Button variant="ghost" className="h-12 rounded-full px-5 text-base text-muted-foreground" onClick={() => navigate('/')}>Look around first</Button>
              </div>
            </StepFrame>
          )}
        </div>
      </main>
      <aside className="sticky top-0 hidden h-screen items-center justify-center bg-surface p-10 lg:flex" aria-hidden="true">
        <PaintedCourt painted={painted} name={name} players={academy ? names : []} />
      </aside>
    </div>
  );
}
