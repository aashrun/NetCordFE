import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusLine } from './shared.jsx';
import { CourtLines, NetLine } from './court/CourtLines.jsx';
import { day, isBusy, matchPeople, playedOn, readingState } from '../lib/words.js';

// A picture from the video, or an empty court while there is none.
export function Thumb({ match, className = '' }) {
  const src = match.thumb || match.artifacts?.thumb;
  const [none, setNone] = useState(!src);
  return (
    <div className={`relative overflow-hidden bg-court ${className}`}>
      {none ? (
        <svg viewBox="-0.6 1.2 14.6 3.7" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <g transform="translate(0 6.1) rotate(-90)"><CourtLines floor={false} opacity={0.4} /><NetLine /></g>
        </svg>
      ) : (
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" onError={() => setNone(true)} />
      )}
    </div>
  );
}

export default function MatchCard({ match, to = `/matches/${match.id}`, showPlayer = true }) {
  const busy = isBusy(match);
  return (
    <Link to={to} className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="relative">
        <Thumb match={match} className="aspect-video rounded-xl" />
        {busy && (
          <div className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-black/50">
            <div className="h-full bg-brand" style={{ width: `${Math.max(3, readingState(match).percent)}%` }} />
          </div>
        )}
      </div>
      <h3 className="mt-3 truncate text-[17px] font-bold text-foreground group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{match.title}</h3>
      <p className="mt-0.5 truncate text-sm text-muted-foreground">{[day(playedOn(match)), showPlayer && matchPeople(match)].filter(Boolean).join(' · ')}</p>
      {match.status !== 'done' && <StatusLine match={match} className="mt-1.5" />}
    </Link>
  );
}
