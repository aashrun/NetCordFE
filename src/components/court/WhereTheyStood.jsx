import { useMemo, useState } from 'react';
import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from './CourtLines.jsx';

// Time on court as dots: the bigger the dot, the longer the player was there.
// You are always at the bottom, the way you see the court when you play.

const BANDS = [
  { key: 'front', label: 'At the net', from: 0, to: 2.0 },
  { key: 'middle', label: 'Middle', from: 2.0, to: 4.5 },
  { key: 'back', label: 'At the back', from: 4.5, to: 6.7 },
];

function dots(player) {
  const m = player?.time_map;
  if (!m?.percent) return [];
  return m.percent.flatMap((row, r) => row.map((p, c) => ({
    x: m.x0 + (c + 0.5) * m.cell, y: m.y0 + (r + 0.5) * m.cell, p, cell: m.cell,
  }))).filter((d) => d.p >= 0.1);
}

function Dots({ list, max, colour, name, onPoint }) {
  return (
    <g>
      {list.map((d) => {
        const r = (d.cell / 2) * 1.04 * Math.sqrt(d.p / max);
        return (
          <g key={`${d.x},${d.y}`} onPointerEnter={() => onPoint({ ...d, name })} onPointerLeave={() => onPoint(null)}>
            <rect x={d.x - d.cell / 2} y={d.y - d.cell / 2} width={d.cell} height={d.cell} fill="transparent" />
            <circle cx={d.x} cy={d.y} r={Math.max(0.035, r)} fill={`hsl(var(--${colour}))`} />
          </g>
        );
      })}
    </g>
  );
}

// The share of time in each part of a half, written next to it.
function BandLabels({ zones, colour, up }) {
  if (!zones) return null;
  const at = (d) => (up ? NET_Y - d : NET_Y + d);
  const x = COURT_W + 0.75;
  return (
    <g>
      {BANDS.map((b) => {
        const mid = at((b.from + b.to) / 2);
        return (
          <g key={b.key}>
            <line
              x1={x} x2={x} y1={at(b.from) + (up ? -0.12 : 0.12)} y2={at(b.to) + (up ? 0.12 : -0.12)}
              stroke={`hsl(var(--${colour}))`} strokeWidth="0.07" strokeLinecap="round" opacity="0.9"
            />
            <text x={x + 0.3} y={mid - 0.02} fontSize="0.58" className="numbers" fill="hsl(var(--foreground))">{zones[b.key]}%</text>
            <text x={x + 0.3} y={mid + 0.44} fontSize="0.35" fontWeight="500" fill="hsl(var(--muted-foreground))">{b.label}</text>
          </g>
        );
      })}
    </g>
  );
}

export default function WhereTheyStood({ you, them, zones, theirZones, youName = 'You', theirName = 'Opponent', turned = false, inRallies = true, bare = false, className }) {
  const [point, setPoint] = useState(null);
  const [mine, theirs, max] = useMemo(() => {
    const a = dots(you);
    const b = dots(them);
    return [a, b, Math.max(1e-6, ...a.map((d) => d.p), ...b.map((d) => d.p))];
  }, [you, them]);
  if (!mine.length && !theirs.length) return null;

  const share = (v) => (v < 1 ? 'less than 1%' : `${Math.round(v)}%`);
  const time = inRallies ? 'the rally time' : 'the time';
  return (
    <figure className={className}>
      <svg
        viewBox={bare ? `-0.75 -1.45 ${COURT_W + 1.5} ${COURT_L + 2.9}` : `-0.75 -1.45 ${COURT_W + 4.15} ${COURT_L + 2.9}`} className="block w-full" role="img"
        aria-label={`The court from above. ${youName}: ${zones ? BANDS.map((b) => `${b.label.toLowerCase()} ${zones[b.key]}%`).join(', ') : ''}.`}
      >
        <CourtLines opacity={0.42} />
        <g transform={turned ? `rotate(180 ${COURT_W / 2} ${NET_Y})` : undefined}>
          <Dots list={theirs} max={max} colour="them" name={theirName} onPoint={setPoint} />
          <Dots list={mine} max={max} colour="you" name={youName} onPoint={setPoint} />
        </g>
        <NetLine />
        <text x={COURT_W / 2} y={-0.8} textAnchor="middle" fontSize="0.46" fontWeight="700" fill="hsl(var(--them))">{theirName}</text>
        <text x={COURT_W / 2} y={COURT_L + 1.15} textAnchor="middle" fontSize="0.46" fontWeight="700" fill="hsl(var(--you))">{youName}</text>
        {!bare && <BandLabels zones={theirZones} colour="them" up />}
        {!bare && <BandLabels zones={zones} colour="you" />}
      </svg>
      {!bare && <figcaption className="mt-1 text-sm text-muted-foreground" aria-live="off">
        {point ? `${point.name}: ${share(point.p)} of ${time} on this spot.` : `The bigger the dot, the longer the player stood there${inRallies ? ' during rallies' : ''}.`}
      </figcaption>}
    </figure>
  );
}
