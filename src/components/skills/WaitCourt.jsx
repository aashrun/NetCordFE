import { useState } from 'react';
import { Play } from 'lucide-react';
import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';
import { cn } from '../../lib/utils.js';

const NAME = { net_shot: 'net shot', cross_net: 'cross net shot', lift: 'lift', clear: 'clear', drop: 'drop', push: 'push', smash: 'smash', drive: 'drive', rush: 'tap at the net' };
const ZONE = 0.6;             // m around the place of the best: that is in place (NetCordML/skills/footwork.py)

function metres(m) {
  const cm = Math.round(Math.abs(m) * 10) * 10;
  return { 50: 'half a metre', 100: 'a metre' }[cm] || `${cm} cm`;
}
const missed = (p) => p.n - p.inPlace;
const times = (n) => ({ 1: 'once', 2: 'twice' }[n] || `${n} times`);
const side = ({ at, best }) => {
  const [x, y] = [at[0] - best[0], at[1] - best[1]];
  return Math.abs(x) > Math.abs(y) ? 'too far to one side' : y > 0 ? 'too far back' : 'too close to the net';
};
// what most of them have in common: "mostly too close to the net"
function mostly(spots) {
  const [way, n] = Object.entries(spots.reduce((all, s) => ({ ...all, [side(s)]: (all[side(s)] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0] || [];
  return n >= 3 && n >= 0.6 * spots.length ? `, mostly ${way}` : '';
}

// The place of a player next to the place of the best, on the near half of the court
function Half({ children, className, label }) {
  return (
    <svg viewBox={`-0.3 ${NET_Y - 0.35} ${COURT_W + 0.6} ${COURT_L - NET_Y + 0.6}`} className={className} role="img" aria-label={label}>
      <CourtLines opacity={0.35} />
      {children}
      <NetLine />
    </svg>
  );
}
const Way = ({ s }) => !s.ok && <line x1={s.at[0]} y1={s.at[1]} x2={s.best[0]} y2={s.best[1]} stroke="hsl(var(--danger))" strokeWidth="0.04" strokeDasharray="0.1 0.07" />;

// One of these moments in small, for a corner of a picture
export function SpotCourt({ spot, className }) {
  return (
    <Half className={className} label={spot.ok ? 'In place' : `Not in place: ${side(spot)}`}>
      <circle cx={spot.best[0]} cy={spot.best[1]} r={ZONE} fill="hsl(var(--best))" opacity="0.6" />
      <Way s={spot} />
      <circle cx={spot.at[0]} cy={spot.at[1]} r="0.24" fill={`hsl(var(--${spot.ok ? 'success' : 'danger'}))`} stroke="hsl(var(--background))" strokeWidth="0.07" />
    </Half>
  );
}
const tone = (p) => (p.inPlace / p.n >= 0.85 ? 'bg-success' : p.inPlace / p.n >= 0.7 ? 'bg-warning' : 'bg-danger');

// Where a player stands when the opponent hits, after each of their own strokes, and where the best would. onSee: ([spots], sentence) shows them.
export default function WaitCourt({ places, own, onSee }) {
  const [picked, setPicked] = useState([...places].sort((a, b) => missed(b) - missed(a))[0]?.after);
  const now = places.find((p) => p.after === picked);
  if (!now) return null;
  const [you, your] = own ? ['you', 'your'] : ['they', 'their'];
  const out = now.spots.filter((s) => !s.ok);
  const after = `After ${your} ${NAME[now.after]} ${you}`;
  const off = now.deep == null ? null : now.deep > 0
    ? { say: `${after} wait ${metres(now.deep)} too far back.`, why: 'From there the next net shot is further away.' }
    : { say: `${after} wait ${metres(now.deep)} too close to the net.`, why: `From there the next lift gets behind ${own ? 'you' : 'them'} sooner.` };
  const say = off?.say || (out.length ? `${after} are out of place ${times(out.length)} in ${now.n}${mostly(out)}.` : `${after} are always in place.`);
  return (
    <div className="keep-together grid gap-x-10 gap-y-6 border-t border-border py-5 sm:grid-cols-[300px_minmax(0,1fr)] print:grid-cols-[200px_minmax(0,1fr)]">
      <Half className="w-full" label={`Where ${you} stand after a ${NAME[now.after]} when the opponent hits`}>
        <g opacity="0.38">{now.spots.map((s) => <circle key={`${s.rally}:${s.n}`} cx={s.best[0]} cy={s.best[1]} r={ZONE} fill="hsl(var(--best))" />)}</g>
        {now.spots.map((s) => (
          <g key={`${s.rally}:${s.n}`} onClick={() => onSee([s], say)} className="cursor-pointer">
            <Way s={s} />
            <circle cx={s.at[0]} cy={s.at[1]} r="0.14" fill={`hsl(var(--${s.ok ? 'success' : 'danger'}))`} stroke="hsl(var(--background))" strokeWidth="0.045" />
          </g>
        ))}
      </Half>
      <div>
        <p className="text-[15px] text-muted-foreground">Where {you} stand when the opponent hits, after {your} own …</p>
        <ul className="mt-2.5 flex flex-wrap gap-2 print:hidden">
          {places.map((p) => (
            <li key={p.after}>
              <button
                type="button" aria-pressed={p.after === picked} onClick={() => setPicked(p.after)}
                className={cn('flex h-10 items-center gap-2 rounded-full border px-3.5 text-[15px] font-semibold transition-colors', p.after === picked ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-foreground/50')}
              >
                <span className={cn('h-2.5 w-2.5 rounded-full', tone(p))} />{NAME[p.after]}
              </button>
            </li>
          ))}
        </ul>
        <h4 className="mt-5 text-xl font-bold text-foreground">{say}</h4>
        {off && <p className="mt-1 text-[15px] leading-6 text-foreground/85">{off.why}</p>}
        <div className="mt-3.5 flex h-6 max-w-md gap-0.5" role="img" aria-label={`${now.inPlace} of ${now.n} in place`}>
          {now.inPlace > 0 && <span className="numbers flex min-w-7 items-center justify-center rounded-[4px] bg-success text-[13px] text-background" style={{ flexGrow: now.inPlace, flexBasis: 0 }}>{now.inPlace}</span>}
          {out.length > 0 && <span className="numbers flex min-w-7 items-center justify-center rounded-[4px] bg-danger text-[13px] text-background" style={{ flexGrow: out.length, flexBasis: 0 }}>{out.length}</span>}
        </div>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground"><span className="text-success">●</span> in place · <span className="text-danger">●</span> not in place · <span className="text-best">●</span> where the best would stand after the same stroke</p>
        {out.length > 0 && (
          <button type="button" onClick={() => onSee(out, say)} className="mt-4 flex h-10 items-center gap-2 rounded-full border border-border px-4 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground/60 print:hidden">
            <Play className="h-3.5 w-3.5 fill-current" /> See {out.length === 1 ? 'the one that was' : `the ${out.length} that were`} not
          </button>
        )}
      </div>
    </div>
  );
}
