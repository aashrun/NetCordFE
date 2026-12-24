import { useState } from 'react';
import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';
import { scoreOf } from '../../lib/book.js';

const COLOUR = { you: 'hsl(var(--you))', them: 'hsl(var(--them))' };
const EDGE = 1.15;           // m around the court; what landed further out is drawn at the edge

const keep = (v, low, high) => Math.min(high, Math.max(low, v));

// Where every point ended. A cross is a mistake, a dot a winner, in the colour of the one who hit it.
export default function EndingsCourt({ book, names, onPick, className }) {
  const [over, setOver] = useState(null);
  const marks = book.points.filter((p) => p.point && p.ending.by && (p.ending.land || p.ending.kind === 'net')).map((p) => {
    const { land, kind, by } = p.ending;
    const x = land ? land[0] : p.strokes.at(-1)?.at?.[0] ?? COURT_W / 2;
    // a shot into the net is drawn just in front of it, on the side of the one who hit it
    const y = kind === 'net' ? NET_Y + (by === 'you' ? 0.3 : -0.3) : land[1];
    return { p, by, miss: Boolean(p.ending.mistake), x: keep(x, -EDGE, COURT_W + EDGE), y: keep(y, -EDGE, COURT_L + EDGE) };
  });
  return (
    <figure className={className}>
      <svg viewBox={`-1.6 -1.9 ${COURT_W + 3.2} ${COURT_L + 3.8}`} className="block w-full" role="img" aria-label="The court from above, with the place where every point ended">
        <CourtLines opacity={0.42} />
        <NetLine />
        <text x={COURT_W / 2} y={-1.35} textAnchor="middle" fontSize="0.46" fontWeight="700" fill={COLOUR.them}>{names.them}</text>
        <text x={COURT_W / 2} y={COURT_L + 1.7} textAnchor="middle" fontSize="0.46" fontWeight="700" fill={COLOUR.you}>{names.you}</text>
        {marks.map(({ p, by, miss, x, y }) => (
          <g key={p.id} transform={`translate(${x} ${y})`} className="cursor-pointer" onClick={() => onPick(p)} onPointerEnter={() => setOver(p)} onPointerLeave={() => setOver(null)}>
            <circle r="0.42" fill={over === p ? 'hsl(var(--foreground) / 0.14)' : 'transparent'} />
            {miss
              ? <path d="M-0.15,-0.15 0.15,0.15M0.15,-0.15 -0.15,0.15" stroke={COLOUR[by]} strokeWidth="0.1" strokeLinecap="round" />
              : <circle r="0.17" fill={COLOUR[by]} stroke="hsl(var(--court))" strokeWidth="0.05" />}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 min-h-10 text-sm leading-5 text-muted-foreground print:text-[10px] print:leading-[14px]">
        {over ? <><span className="numbers text-foreground">{scoreOf(over.before)}</span> {over.ending.text}</> : 'Where every point ended. Cross: a mistake. Dot: a winner. In the colour of the one who hit it.'}
      </figcaption>
    </figure>
  );
}
