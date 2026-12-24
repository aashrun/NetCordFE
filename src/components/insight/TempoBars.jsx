import { useRef, useState } from 'react';
import { scoreOf } from '../../lib/book.js';
import { useWidth } from '../../lib/useWidth.js';

const HIGH = 210;
const TOP = 26;
const BOTTOM = 24;
const COLOUR = { you: 'hsl(var(--you))', them: 'hsl(var(--them))' };

// One bar for every point, in the order they were played: how fast somebody was in it. Points they
// won are full, points they lost pale. Tap one to watch it.
export default function TempoBars({ book, rows, measure, mean, show, who, names, active, onPick, what }) {
  const box = useRef(null);
  const width = useWidth(box);
  const [over, setOver] = useState(null);
  const list = rows.map((r) => ({ p: book.byId[r.id], v: r[measure] })).filter((r) => r.p?.point);
  if (!list.length) return null;
  const top = Math.max(...list.map((r) => r.v || 0), mean * 1.2);
  const step = width / list.length;
  const gap = step > 9 ? 2 : step > 4 ? 1 : 0;
  const y = (v) => TOP + (1 - v / top) * (HIGH - TOP - BOTTOM);
  const said = over ?? list.findIndex((r) => r.p.id === active);
  const one = list[said];
  // a label under a bar now and then, never closer than 46 px
  const every = Math.max(1, Math.ceil(46 / step));
  const under = (i) => {
    const x = i * step + step / 2;
    if (!i) return { x: 0, textAnchor: 'start' };
    return x + 18 > width ? { x: width, textAnchor: 'end' } : { x, textAnchor: 'middle' };
  };
  return (
    <div ref={box} className="min-w-0">
      <svg width={width} height={HIGH} viewBox={`0 0 ${width} ${HIGH}`} className="block h-auto max-w-full" role="img" aria-label={`${names[who]}, point by point: ${list.map((r) => (r.v == null ? '-' : show(r.v))).join(', ')}`} onPointerLeave={() => setOver(null)}>
        {list.map(({ p, v }, i) => (
          <g key={p.id} className="cursor-pointer" onClick={() => onPick(p)} onPointerEnter={() => setOver(i)}>
            <rect x={i * step} y={0} width={step} height={HIGH - BOTTOM} fill={i === said ? 'hsl(var(--foreground) / 0.07)' : 'transparent'} />
            {v != null && <rect x={i * step + gap / 2} y={y(v)} width={Math.max(1, step - gap)} height={HIGH - BOTTOM - y(v)} rx={Math.min(3, step / 4)} fill={COLOUR[who]} opacity={p.winner === who ? 1 : 0.38} />}
            {i % every === 0 && <text {...under(i)} y={HIGH - 6} fontSize="11" fill="hsl(var(--muted-foreground))" className="tabular-nums">{scoreOf(p.before)}</text>}
          </g>
        ))}
        <line x1="0" x2={width} y1={y(mean)} y2={y(mean)} stroke="hsl(var(--foreground))" strokeDasharray="3 4" strokeOpacity="0.55" />
      </svg>
      <p className="mt-2 min-h-10 text-sm leading-5 text-muted-foreground print:text-[11px] print:leading-4">
        {one?.v != null
          ? <><span className="numbers text-foreground">{scoreOf(one.p.before)}: {show(one.v)}</span> · {one.p.ending.text}</>
          : <>{what} Full bars: points won. Dashed line: the average, {show(mean)}.</>}
      </p>
    </div>
  );
}
