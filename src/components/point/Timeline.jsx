import { scoreOf } from '../../lib/book.js';
import { plural } from '../../lib/words.js';
import { cn } from '../../lib/utils.js';

const TONE = { you: 'bg-you', them: 'bg-them' };

// Every rally on one line: as long as it lasted, as tall as it had strokes, in the colour of the winner.
export default function Timeline({ rallies, duration, now, active, onPick, names }) {
  const most = Math.max(1, ...rallies.map((r) => r.shots));
  return (
    <div className="relative h-12 overflow-hidden rounded-md bg-muted/70" aria-label="All rallies of the match">
      {rallies.map((r) => (
        <button
          key={r.id} type="button" onClick={() => onPick(r)} aria-label={`Play rally ${r.number}`}
          title={`${r.before ? `At ${scoreOf(r.before)}` : `Rally ${r.number}`}: ${plural(r.shots, 'stroke')}${r.winner ? `, won by ${names[r.winner].toLowerCase()}` : ''}`}
          className={cn('absolute bottom-0 min-w-[3px] rounded-t-sm transition-opacity hover:opacity-100', TONE[r.winner] || 'bg-foreground/45', active === r.id ? 'opacity-100' : 'opacity-60')}
          style={{
            left: `${(r.startSec / duration) * 100}%`,
            width: `${((r.endSec - r.startSec) / duration) * 100}%`,
            height: `${28 + 64 * (r.shots / most)}%`,
          }}
        />
      ))}
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-danger" style={{ left: `${Math.min(100, (now / duration) * 100)}%` }} />
    </div>
  );
}
