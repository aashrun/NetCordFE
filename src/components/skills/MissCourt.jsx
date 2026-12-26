import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';

// Where the strokes were hit that a sentence is about, and where the shuttle went.
export default function MissCourt({ book, proof, className }) {
  const rows = proof.map(({ rally }) => book.byId[rally]).filter(Boolean).map((p) => ({ id: p.id, at: p.strokes[p.ending.stroke]?.at || p.strokes.at(-1)?.at, land: p.ending.land, kind: p.ending.kind })).filter((r) => r.at && r.land);
  return (
    <svg viewBox={`-0.7 -0.8 ${COURT_W + 1.4} ${COURT_L + 1.4}`} className={className} aria-hidden="true">
      <CourtLines opacity={0.4} />
      <NetLine />
      {rows.map((r) => {
        // into the net: the way ends there
        const k = r.kind === 'net' ? (NET_Y - r.at[1]) / (r.land[1] - r.at[1] || 1) : 1;
        const end = r.kind === 'net' && k > 0 && k < 1.5 ? [r.at[0] + (r.land[0] - r.at[0]) * k, NET_Y] : r.land;
        return (
          <g key={r.id}>
            <line x1={r.at[0]} y1={r.at[1]} x2={end[0]} y2={end[1]} stroke="hsl(var(--you))" strokeWidth="0.07" strokeLinecap="round" opacity="0.8" />
            <circle cx={r.at[0]} cy={r.at[1]} r="0.16" fill="hsl(var(--you))" />
            <path d={`M${end[0] - 0.17},${end[1] - 0.17}l0.34,0.34m0,-0.34l-0.34,0.34`} stroke="hsl(var(--danger))" strokeWidth="0.1" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
