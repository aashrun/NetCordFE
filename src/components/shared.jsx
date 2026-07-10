import { Badge } from './ui/badge.jsx';
import { cn } from '../lib/utils.js';

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display-title text-4xl text-foreground">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-sm text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

const STATUS = {
  queued: { label: 'Queued', variant: 'muted' },
  processing: { label: 'Analyzing video', variant: 'brand', pulse: true },
  awaiting_calibration: { label: 'Needs calibration', variant: 'warning' },
  analyzing: { label: 'Crunching analytics', variant: 'brand', pulse: true },
  done: { label: 'Analyzed', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
};

export function StatusBadge({ status, pct }) {
  const s = STATUS[status] || { label: status, variant: 'muted' };
  return (
    <Badge variant={s.variant} className={cn('mono-label', s.pulse && 'animate-pulse')}>
      {s.label}
      {s.pulse && typeof pct === 'number' ? ` ${pct}%` : ''}
    </Badge>
  );
}

export function MonoStat({ label, value, unit }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border py-2 last:border-b-0">
      <span className="mono-label text-muted-foreground">{label}</span>
      <span className="display-title text-2xl text-foreground">
        {value ?? '—'}
        {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
      </span>
    </div>
  );
}

export function ZoneGrid({ zones, side }) {
  if (!zones) return null;
  // Rows are distance from the net; render net at top for the near player's
  // half and at the bottom for the far player's half so it reads like the court.
  const rows = side === 'near' ? ['front', 'mid', 'rear'] : ['rear', 'mid', 'front'];
  return (
    <div>
      <div className="mono-label mb-1 text-center text-muted-foreground">
        {side === 'near' ? 'net' : 'baseline'}
      </div>
      <div className="grid grid-cols-2 gap-1">
        {rows.flatMap((band) =>
          ['left', 'right'].map((lr) => {
            const key = `${band}_${side === 'near' ? lr : lr === 'left' ? 'right' : 'left'}`;
            const v = zones[key] ?? 0;
            return (
              <div
                key={band + lr}
                className="relative flex h-12 items-center justify-center rounded-sm border border-border"
                style={{ backgroundColor: `hsl(74 90% 58% / ${Math.min(v, 60) / 75})` }}
              >
                <span className="mono-label text-foreground">{Math.round(v)}%</span>
                <span className="absolute bottom-0.5 right-1 text-[9px] uppercase text-muted-foreground">
                  {band}
                </span>
              </div>
            );
          })
        )}
      </div>
      <div className="mono-label mt-1 text-center text-muted-foreground">
        {side === 'near' ? 'baseline' : 'net'}
      </div>
    </div>
  );
}

export function Delta({ value }) {
  if (value === null || value === undefined) return null;
  const up = value > 0;
  return (
    <span className={cn('mono-label', up ? 'text-brand' : value < 0 ? 'text-danger' : 'text-muted-foreground')}>
      {up ? '▲' : value < 0 ? '▼' : '·'} {Math.abs(value)}%
    </span>
  );
}
