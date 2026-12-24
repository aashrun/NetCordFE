import { useRef, useState } from 'react';
import { scoreOf } from '../../lib/book.js';
import { useWidth } from '../../lib/useWidth.js';

const TOP = 14;
const BOTTOM = 22;
const LEFT = 30;
const COLOUR = { you: 'hsl(var(--you))', them: 'hsl(var(--them))' };

// The score of one game, point by point: a line for each player that goes up when they win one.
// Tap a point to see what happened. to: how many points win a game.
export default function ScoreLine({ game, to, names, active, onPick, height = 250, first = true }) {
  const box = useRef(null);
  const width = useWidth(box);
  const [over, setOver] = useState(null);
  const points = game.points.filter((p) => p.point);
  if (!points.length) return null;

  const right = Math.min(120, 26 + 9 * Math.max(names.youShort.length, names.themShort.length) + 22);
  const from = points[0].before;
  const low = Math.max(0, Math.min(...from) - (Math.min(...from) ? 1 : 0));
  const high = Math.max(to, game.you, game.them);
  const x = (i) => LEFT + (i / points.length) * (width - LEFT - right);
  const y = (v) => TOP + ((high - v) / (high - low)) * (height - TOP - BOTTOM);
  const line = (k) => points.reduce((d, p, i) => `${d}H${x(i + 1)}${p.after[k] !== p.before[k] ? `V${y(p.after[k])}` : ''}`, `M${x(0)},${y(from[k])}`);
  const end = [game.you, game.them];
  const near = Math.abs(y(end[0]) - y(end[1])) < 18;                        // the two names at the end must not touch
  const labelY = (k) => Math.max(11, y(end[k]) + (near ? (end[k] >= end[1 - k] ? -7 : 11) : 5));
  const shown = over ?? points.findIndex((p) => p.id === active);
  const point = points[shown];
  const told = over == null ? null : point;                                // the words only while somebody points at it
  const grid = [0, 5, 10, 15, 20, 25, 30].filter((v) => v >= low && v <= high);
  const at = (e) => {
    const b = box.current.getBoundingClientRect();
    const i = Math.floor(((e.clientX - b.left - LEFT) / (width - LEFT - right)) * points.length);
    return i >= 0 && i < points.length ? i : null;
  };

  return (
    <div ref={box} className="relative min-w-0">
      <svg
        width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block h-auto max-w-full cursor-pointer touch-pan-y" role="img"
        aria-label={`Game ${game.game}: ${points.map((p) => scoreOf(p.after)).join(', ')}`}
        onPointerMove={(e) => setOver(at(e))} onPointerLeave={() => setOver(null)}
        onClick={(e) => { const i = at(e); if (i != null) onPick?.(points[i]); }}
      >
        {grid.map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={width - right} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeWidth="1" />
            <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="hsl(var(--muted-foreground))" className="tabular-nums">{v}</text>
          </g>
        ))}
        {point && <rect x={x(shown)} y={TOP - 4} width={x(shown + 1) - x(shown)} height={height - TOP - BOTTOM + 8} fill="hsl(var(--foreground))" opacity="0.07" rx="3" />}
        {['them', 'you'].map((who) => (
          <path key={who} d={line(who === 'you' ? 0 : 1)} fill="none" stroke={COLOUR[who]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {['you', 'them'].map((who, k) => (
          <g key={who}>
            <circle cx={x(points.length)} cy={y(end[k])} r="5" fill={COLOUR[who]} stroke="hsl(var(--background))" strokeWidth="2" />
            <text x={x(points.length) + 11} y={labelY(k)} fontSize="13" fontWeight="700" fill="hsl(var(--foreground))">{names[`${who}Short`]} <tspan className="tabular-nums">{end[k]}</tspan></text>
          </g>
        ))}
        <text x={LEFT} y={height - 4} fontSize="12" fill="hsl(var(--muted-foreground))">{from[0] || from[1] ? `${first ? 'the video starts at' : 'seen from'} ${scoreOf(from)}${first ? '' : ' on'}` : 'love all'}</text>
      </svg>
      {told && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-[230px] rounded-lg border border-border bg-background px-3 py-2 shadow-lg"
          style={{ left: Math.min(Math.max(0, x(shown) + (x(shown) > width / 2 ? -246 : 26)), Math.max(0, width - 230)) }}
        >
          <p className="numbers text-[15px] text-foreground">{scoreOf(told.before)} <span className="text-muted-foreground">→</span> {scoreOf(told.after)}</p>
          <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{told.ending.text}</p>
        </div>
      )}
    </div>
  );
}
