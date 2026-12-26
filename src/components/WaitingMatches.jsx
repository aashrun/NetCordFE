import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Thumb } from './MatchCard.jsx';
import { READING_STEPS, friendlyError, isBusy, readingState } from '../lib/words.js';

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
      {step >= 0 && <span className="numbers shrink-0 text-2xl text-foreground">{percent}%</span>}
    </Link>
  );
}

// Matches that are being read or that wait for help.
export default function WaitingMatches({ matches }) {
  const help = matches.filter((m) => m.status === 'awaiting_calibration' || m.status === 'failed');
  const busy = matches.filter(isBusy).reverse();
  if (!help.length && !busy.length) return null;
  return (
    <div className="mb-6 grid gap-3">
      {help.slice(0, 3).map((m) => <NeedsHelp key={m.id} match={m} />)}
      {busy.slice(0, 3).map((m) => <InProgress key={m.id} match={m} />)}
    </div>
  );
}
