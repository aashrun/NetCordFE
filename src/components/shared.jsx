import { cn } from '../lib/utils.js';
import { STATUS, isWaiting, readingState } from '../lib/words.js';

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0">
        <h1 className="display-title text-[34px] text-foreground sm:text-[42px]">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-base leading-7 text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

const DOT = { good: 'bg-success', warning: 'bg-warning', danger: 'bg-danger' };

// The state of a match: a dot and plain words.
export function StatusLine({ match, className }) {
  const waiting = isWaiting(match);
  const s = STATUS[waiting ? 'queued' : match.status] || { label: match.status };
  const { percent } = readingState(match);
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm font-semibold text-foreground', className)}>
      <span className={cn('h-2 w-2 shrink-0 rounded-full', DOT[s.tone] || 'bg-brand-ink', s.busy && !waiting && 'animate-pulse')} />
      {s.label}{s.busy && !waiting ? ` · ${percent}%` : ''}
    </span>
  );
}

// Time in six parts of one half, net on top.
export function ZoneGrid({ zones, colour = 'you' }) {
  if (!zones) return null;
  return (
    <div>
      <div className="mb-1 border-t-2 border-foreground pt-1 text-center text-xs text-muted-foreground">net</div>
      <div className="grid grid-cols-2 gap-1">
        {['front', 'mid', 'rear'].flatMap((band) => ['left', 'right'].map((lr) => {
          const v = zones[`${band}_${lr}`] ?? 0;
          return (
            <div
              key={band + lr}
              className="flex h-12 items-center justify-center rounded-sm border border-border text-sm font-semibold tabular-nums text-foreground"
              style={{ backgroundColor: `hsl(var(--${colour}) / ${Math.min(v, 60) / 110})` }}
              title={`${{ front: 'At the net', mid: 'Middle', rear: 'At the back' }[band]}, ${lr}`}
            >
              {Math.round(v)}%
            </div>
          );
        }))}
      </div>
      <div className="mt-1 text-center text-xs text-muted-foreground">back</div>
    </div>
  );
}

export function Loading({ children = 'Loading …' }) {
  return <p className="animate-pulse py-16 text-center text-[15px] font-medium text-muted-foreground">{children}</p>;
}
