import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import VideoDrop from '../components/VideoDrop.jsx';
import MatchCard, { Thumb } from '../components/MatchCard.jsx';
import FilmingGuide from '../components/FilmingGuide.jsx';
import WhereTheyStood from '../components/court/WhereTheyStood.jsx';
import { Loading } from '../components/shared.jsx';
import { useAccount } from '../lib/account.jsx';
import { getMatch } from '../lib/api.js';
import { holdVideo } from '../lib/pendingVideo.js';
import { useMatches } from '../lib/useMatches.js';
import { READING_STEPS, day, firstName, friendlyError, isBusy, matchPeople, plural, readingState, whoIsWho } from '../lib/words.js';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

// A match that waits for the person: say what is needed, one button.
function NeedsHelp({ match }) {
  const failed = match.status === 'failed';
  return (
    <Link to={`/matches/${match.id}`} className="group flex min-w-0 items-center gap-4 rounded-2xl border border-warning/60 bg-warning-subtle/50 p-4 hover:border-warning sm:gap-5 sm:pr-6">
      <Thumb match={match} className="aspect-video w-20 shrink-0 rounded-lg sm:w-36" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold text-foreground">{failed ? 'This video did not work' : 'Show us the court'}</span>
        <span className="block text-[15px] leading-6 text-foreground/80 [overflow-wrap:anywhere]">
          <span className="font-semibold">{match.title}</span>{': '}
          {failed ? friendlyError(match.error) : 'we could not find the lines by ourselves. It takes four taps.'}
        </span>
      </span>
      <ArrowRight className="h-6 w-6 shrink-0 text-foreground transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function InProgress({ match }) {
  const { step, percent } = readingState(match);
  return (
    <Link to={`/matches/${match.id}`} className="group flex min-w-0 items-center gap-4 rounded-2xl bg-background p-4 sm:gap-5 sm:pr-6">
      <Thumb match={match} className="aspect-video w-20 shrink-0 rounded-lg sm:w-36" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-bold text-foreground">{match.title}</span>
        <span className="block text-[15px] text-muted-foreground">{step < 0 ? 'Waiting for its turn' : READING_STEPS[step].title}</span>
        <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-foreground/10">
          <span className="block h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${Math.max(2, percent)}%` }} />
        </span>
      </span>
      <span className="numbers shrink-0 text-2xl text-foreground">{percent}%</span>
    </Link>
  );
}

// The newest report, as big as it deserves.
function LatestReport({ id }) {
  const [match, setMatch] = useState(null);
  useEffect(() => { getMatch(id).then(setMatch).catch(() => {}); }, [id]);
  if (!match?.report) return <div className="h-[430px] animate-pulse rounded-2xl bg-background" />;
  const { report } = match;
  const who = whoIsWho(match);
  const side = match.playerSide || 'near';
  const at = (s) => match.stats?.players?.find((p) => p.side === s);
  const f = report.facts;
  const facts = [
    report.score.known && [`${report.score.won} of ${report.score.won + report.score.lost}`, 'rallies won'],
    f.ranM != null && [`${f.ranM} m`, 'run'],
    f.rallies > 0 && [f.rallies, f.rallies === 1 ? 'rally' : 'rallies'],
    f.topKmh != null && [`${f.topKmh}`, 'top km/h'],
  ].filter(Boolean).slice(0, 3);
  return (
    <Link to={`/matches/${match.id}`} className="group grid overflow-hidden rounded-2xl bg-background outline-none transition-shadow hover:ring-2 hover:ring-brand-ink focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_220px]">
      <div className="flex min-w-0 flex-col p-6 sm:p-8">
        <p className="text-[15px] text-muted-foreground">
          <span className="font-semibold text-foreground">Latest report</span> · {day(match.createdAt)}
        </p>
        {report.outdated ? (
          <>
            <p className="display-title mt-4 text-[30px] text-foreground">{match.title}</p>
            <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">This report is from an older version, which measured distances too long. Open it to read the video again.</p>
          </>
        ) : (
          <>
            <p className="display-title mt-4 max-w-[16ch] text-balance text-[32px] text-foreground sm:text-[40px]">{report.headline}</p>
            <dl className="mt-7 grid grid-cols-3 gap-x-4 sm:flex sm:flex-wrap sm:gap-x-9 sm:gap-y-4">
              {facts.map(([value, label]) => (
                <div key={label}>
                  <dd className="numbers whitespace-nowrap text-2xl leading-none text-foreground sm:text-[28px]">{value}</dd>
                  <dt className="mt-1.5 text-sm text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
          </>
        )}
        <p className="mt-auto flex min-w-0 items-center gap-2 pt-8 text-base font-bold text-foreground">
          <span className="shrink-0">{report.outdated ? 'Open' : 'Open the report'}</span>
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
          <span className="ml-3 hidden truncate text-sm font-normal text-muted-foreground sm:block">{[!report.outdated && match.title, matchPeople(match)].filter(Boolean).join(' · ')}</span>
        </p>
      </div>
      <div className="hidden items-center justify-center py-6 pr-4 sm:flex">
        {!report.outdated && at(side)?.time_map ? (
          <WhereTheyStood bare you={at(side)} them={at(side === 'near' ? 'far' : 'near')} youName={who.you} theirName={who.them} turned={side === 'far'} className="w-full" />
        ) : (
          <Thumb match={match} className="aspect-[3/4] w-full rounded-xl" />
        )}
      </div>
    </Link>
  );
}

export default function Overview() {
  const { account } = useAccount();
  const navigate = useNavigate();
  const { matches } = useMatches();
  const add = (file) => { holdVideo(file); navigate('/matches/new'); };
  const academy = account?.type === 'academy';
  const name = academy ? account?.name : firstName(account?.name);

  if (!matches) return <Loading />;

  if (!matches.length) {
    return (
      <>
        <h1 className="display-title text-balance text-[38px] text-foreground sm:text-[56px]">{greeting()}{name ? `, ${name}` : ''}.</h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
          Add a video of a singles match. You get back how far {academy ? 'your player' : 'you'} ran, where {academy ? 'they' : 'you'} stood, every rally to watch again, and what to work on.
        </p>
        <VideoDrop onFile={add} title="Add your first match" sub="drop the video here, or tap to choose it" className="mt-9 max-w-3xl" />
        <div className="tramline mb-6 mt-14" />
        <h2 className="display-title mb-6 text-[26px] text-foreground">Where to put the camera</h2>
        <FilmingGuide />
      </>
    );
  }

  const help = matches.filter((m) => m.status === 'awaiting_calibration' || m.status === 'failed');
  const busy = matches.filter(isBusy).reverse();
  const done = matches.filter((m) => m.status === 'done');
  const others = done.slice(1, 7);

  return (
    <>
      <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="display-title text-balance text-[34px] text-foreground sm:text-[46px]">{greeting()}{name ? `, ${name}` : ''}.</h1>
          <p className="mt-2 text-[17px] text-muted-foreground">
            {help.length
              ? `${plural(help.length, 'match', 'matches')} ${help.length === 1 ? 'needs' : 'need'} your help.`
              : busy.length
                ? `We are reading ${busy.length === 1 ? 'a match' : `${busy.length} matches`} for you.`
                : `${plural(done.length, 'report')} ready to read.`}
          </p>
        </div>
      </div>

      {(help.length > 0 || busy.length > 0) && (
        <div className="mb-6 grid gap-3">
          {help.slice(0, 3).map((m) => <NeedsHelp key={m.id} match={m} />)}
          {busy.slice(0, 3).map((m) => <InProgress key={m.id} match={m} />)}
        </div>
      )}

      {done[0] ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
          <LatestReport id={done[0].id} />
          <VideoDrop upright onFile={add} title="Add a match" sub="drop the video here" className="hidden xl:block" />
        </div>
      ) : (
        <VideoDrop onFile={add} title="Add another match" className="max-w-3xl" />
      )}

      {others.length > 0 && (
        <>
          <div className="tramline mb-6 mt-14" />
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="display-title text-[26px] text-foreground">Earlier matches</h2>
            <Link to="/matches" className="text-[15px] font-semibold text-muted-foreground hover:text-foreground">See all</Link>
          </div>
          <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((m) => <MatchCard key={m.id} match={m} showPlayer={academy} />)}
          </div>
        </>
      )}
    </>
  );
}
