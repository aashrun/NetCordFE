import { useState } from 'react';
import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';
import { cn } from '../../lib/utils.js';
import { plural } from '../../lib/words.js';

const BANDS = { front: [NET_Y, 9.4], mid: [9.4, 11], rear: [11, COURT_L] };
const HALF = 0.55;            // m: the middle strip, as in NetCordML/skills/grip.py
const NAME = {
  'front-forehand': 'forehand front corner', 'front-middle': 'middle at the net', 'front-backhand': 'backhand front corner',
  'mid-forehand': 'forehand side, mid court', 'mid-middle': 'middle of the court', 'mid-backhand': 'backhand side, mid court',
  'rear-forehand': 'forehand rear corner', 'rear-middle': 'middle at the back', 'rear-backhand': 'backhand rear corner',
};
const RESULT = [['won', 'won the rally', 'bg-success'], ['ahead', 'made the other one lift', 'bg-success/50'], ['even', 'nothing gained', 'bg-foreground/20'], ['behind', 'gave an attack', 'bg-danger/50'], ['lost', 'lost the rally', 'bg-danger']];

function box(key, left) {
  const [band, side] = key.split('-');
  const [y0, y1] = BANDS[band];
  const c = COURT_W / 2;
  const right = (side === 'forehand') !== left;
  const [x0, x1] = side === 'middle' ? [c - HALF, c + HALF] : right ? [c + HALF, COURT_W - 0.46] : [0.46, c - HALF];
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// What came of the strokes with one side of the racket: a bar from good to bad.
function Outcome({ title, table, colour }) {
  if (!table?.n) return null;
  return (
    <div>
      <p className="flex items-baseline gap-2 text-[15px] text-foreground">
        <span className="h-2.5 w-2.5 self-center rounded-full" style={{ background: colour }} /><span className="font-bold">{title}</span>
        <span className="text-muted-foreground">{plural(table.n, 'stroke')}</span>
      </p>
      <div className="mt-1.5 flex h-6 gap-0.5" style={{ width: '100%' }}>
        {RESULT.filter(([k]) => table[k]).map(([k, text, look]) => (
          <span key={k} title={`${table[k]} ${text}`} className={cn('numbers flex min-w-6 items-center justify-center rounded-[4px] text-[12px]', look, k === 'won' || k === 'lost' ? 'text-background' : 'text-foreground')} style={{ flexGrow: table[k], flexBasis: 0 }}>{table[k]}</span>
        ))}
      </div>
    </div>
  );
}

// Which side of the racket is used where on the court, and what comes of it. onSee: (spot, hand) show those strokes.
export default function GripCourt({ grip, onSee }) {
  const left = grip.racket === 'left';
  const spots = Object.entries(grip.spots || {});
  // first the place where both sides of the racket are used most evenly: that is where the grip is a choice
  const first = spots.filter(([, v]) => v.forehand && v.backhand).sort((a, b) => Math.min(b[1].forehand.n, b[1].backhand.n) - Math.min(a[1].forehand.n, a[1].backhand.n))[0] || spots[0];
  const [picked, setPicked] = useState(first?.[0]);
  if (!spots.length) return null;
  const now = grip.spots[picked];
  const usual = grip.best?.[picked];
  const share = (v) => `${Math.round(100 * v)}%`;
  return (
    <div className="keep-together grid gap-x-10 gap-y-6 border-t border-border pt-5 sm:grid-cols-[300px_minmax(0,1fr)] print:grid-cols-[200px_minmax(0,1fr)]">
      <svg viewBox={`-0.3 ${NET_Y - 0.35} ${COURT_W + 0.6} ${COURT_L - NET_Y + 0.6}`} className="w-full" role="img" aria-label="Forehand and backhand by place on the court">
        <CourtLines opacity={0.35} />
        {spots.map(([key, v]) => {
          const b = box(key, left);
          const [f, h] = [v.forehand?.n || 0, v.backhand?.n || 0];
          const share = f / (f + h);
          return (
            <g key={key} onClick={() => setPicked(key)} className="cursor-pointer" opacity={picked === key ? 1 : 0.75}>
              <rect x={b.x + 0.05} y={b.y + 0.05} width={b.w - 0.1} height={b.h - 0.1} rx="0.1" fill="hsl(var(--background))" fillOpacity="0.55" stroke={picked === key ? 'hsl(var(--foreground))' : 'none'} strokeWidth="0.05" />
              <rect x={b.x + 0.15} y={b.y + b.h - 0.32} width={(b.w - 0.3) * share} height="0.16" rx="0.05" fill="hsl(var(--you))" />
              <rect x={b.x + 0.15 + (b.w - 0.3) * share} y={b.y + b.h - 0.32} width={(b.w - 0.3) * (1 - share)} height="0.16" rx="0.05" fill="hsl(var(--best))" />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 0.08} textAnchor="middle" fontSize="0.42" fontWeight="700" className="numbers" fill="hsl(var(--foreground))">
                {f}<tspan fill="hsl(var(--muted-foreground))" fontSize="0.3"> / {h}</tspan>
              </text>
            </g>
          );
        })}
        <NetLine />
      </svg>
      <div>
        <p className="text-[14px] text-muted-foreground"><span className="text-you">●</span> forehand / <span className="text-best">●</span> backhand side of the racket. Tap a place.</p>
        <h4 className="mt-3 text-xl font-bold text-foreground first-letter:uppercase">{NAME[picked]}</h4>
        <div className="mt-3 grid max-w-md gap-4">
          {[['forehand', 'Forehand', 'hsl(var(--you))'], ['backhand', 'Backhand', 'hsl(var(--best))']].map(([hand, title, colour]) => now?.[hand] && (
            <button key={hand} type="button" className="rounded-xl p-2 text-left hover:bg-muted print:p-0" onClick={() => onSee(picked, hand)}><Outcome title={title} table={now[hand]} colour={colour} /></button>
          ))}
        </div>
        {usual && (
          <p className="mt-4 text-[15px] leading-6 text-foreground/85">
            The best here: {[usual.round > 0.02 && `${share(usual.round)} round the head`, usual.forehand > 0.005 && `${share(usual.forehand)} forehand`, usual.backhand > 0.005 && `${share(usual.backhand)} backhand`].filter(Boolean).join(', ')}.
          </p>
        )}
        <p className="mt-3 text-[13px] leading-5 text-muted-foreground">Green: it won the rally or made the opponent lift. Red: the opponent could attack, or the rally was lost.</p>
      </div>
    </div>
  );
}
