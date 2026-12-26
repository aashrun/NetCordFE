import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import MatchCard from '../components/MatchCard.jsx';
import Notice from '../components/Notice.jsx';
import PlayerDashboard from '../components/dashboard/PlayerDashboard.jsx';
import MatchHeader from '../components/match/MatchHeader.jsx';
import Report from '../components/report/Report.jsx';
import { Loading } from '../components/shared.jsx';
import { ThemeToggle } from '../components/theme/ThemeToggle.jsx';
import { GuestAccess } from '../lib/access.jsx';
import { getShared, getSharedMatch, tickSharedPlan } from '../lib/api.js';
import { firstName, playedOn } from '../lib/words.js';

function SharedMatch({ token, id, back }) {
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { setMatch(null); getSharedMatch(token, id).then(setMatch).catch((e) => setError(e.message)); }, [token, id]);
  if (error) return <Notice title="This match cannot be opened" text={error} />;
  if (!match) return <Loading />;
  return (
    <article>
      {back && <Link to={`/r/${token}`} className="mb-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground print:hidden"><ArrowLeft className="h-4 w-4" /> Back</Link>}
      <MatchHeader match={match} />
      <Report match={match} />
    </article>
  );
}

function Home({ data, token, onPlan }) {
  const matches = [...data.matches].sort((a, b) => new Date(playedOn(b)) - new Date(playedOn(a)));
  return (
    <>
      <h1 className="display-title mb-7 text-[34px] text-foreground sm:text-[46px]">Hi {firstName(data.player.name)}.</h1>
      <PlayerDashboard progress={data.progress} self onPlan={onPlan} />
      {matches.length > 0 && (
        <>
          <div className="tramline mb-6 mt-14" />
          <h2 className="display-title mb-6 text-[26px] text-foreground">Your matches</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((m) => <MatchCard key={m.id} match={m} to={`/r/${token}/${m.id}`} showPlayer={false} />)}
          </div>
        </>
      )}
    </>
  );
}

// What somebody sees who was given a link: their own page or one match, without an account and with nothing to set up.
export default function Shared() {
  const { token, matchId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { getShared(token).then(setData).catch((e) => setError(e.message)); }, [token]);
  const tick = useCallback((_, key, day, done) => tickSharedPlan(token, key, day, done), [token]);
  const setPlan = (plan) => setData((d) => ({ ...d, progress: { ...d.progress, plan } }));
  const id = matchId || data?.matchId;
  return (
    <div data-shell className="flex h-dvh w-screen flex-col overflow-hidden bg-surface text-foreground">
      <header className="flex h-16 shrink-0 items-center gap-5 border-b border-border bg-background px-5 sm:px-8 print:hidden">
        <Logo className="h-10 w-auto" />
        {data?.by && <p className="min-w-0 truncate border-l border-border pl-5 text-[15px] text-muted-foreground">from <span className="font-semibold text-foreground">{data.by}</span></p>}
        <div className="ml-auto"><ThemeToggle /></div>
      </header>
      <div data-scroll className="flex-1 overflow-y-auto">
        <main className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-8 lg:px-12 print:max-w-none print:p-0">
          {error && <Notice title="This link does not work" text={error} />}
          {!data && !error && <Loading />}
          {data && (
            <GuestAccess parts={data.parts} matchPath={(m) => `/r/${token}/${m}`} tickPlan={tick}>
              {id ? <SharedMatch token={token} id={id} back={!data.matchId} /> : <Home data={data} token={token} onPlan={setPlan} />}
            </GuestAccess>
          )}
        </main>
      </div>
    </div>
  );
}
