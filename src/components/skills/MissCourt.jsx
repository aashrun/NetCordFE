import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';

// One stroke of a proof: from where it was hit to where it ended. A mistake ends in the net or on the floor, any other stroke
// where the opponent took it.
function wayOf(point, n) {
  const stroke = point.strokes[n];
  if (!stroke?.at) return null;
  if (n !== (point.ending.stroke ?? point.strokes.length - 1)) {
    const end = point.strokes[n + 1]?.at || stroke.land;
    return end && { from: stroke.at, end, missed: false };
  }
  const { land, kind, mistake } = point.ending;
  if (!land) return null;
  const k = kind === 'net' ? (NET_Y - stroke.at[1]) / (land[1] - stroke.at[1] || 1) : 1; // into the net: the way ends there
  const end = kind === 'net' && k > 0 && k < 1.5 ? [stroke.at[0] + (land[0] - stroke.at[0]) * k, NET_Y] : land;
  return { from: stroke.at, end, missed: Boolean(mistake) };
}

// Where the strokes were hit that a sentence is about, and where the shuttle went.
export default function MissCourt({ book, proof, className }) {
  const rows = proof.map(({ rally, n }) => book.byId[rally] && { id: rally, ...wayOf(book.byId[rally], n) }).filter((r) => r?.from);
  return (
    <svg viewBox={`-0.7 -0.8 ${COURT_W + 1.4} ${COURT_L + 1.4}`} className={className} aria-hidden="true">
      <CourtLines opacity={0.4} />
      <NetLine />
      {rows.map(({ id, from, end, missed }) => (
        <g key={id}>
          <line x1={from[0]} y1={from[1]} x2={end[0]} y2={end[1]} stroke="hsl(var(--you))" strokeWidth="0.07" strokeLinecap="round" opacity="0.8" />
          <circle cx={from[0]} cy={from[1]} r="0.16" fill="hsl(var(--you))" />
          {missed
            ? <path d={`M${end[0] - 0.17},${end[1] - 0.17}l0.34,0.34m0,-0.34l-0.34,0.34`} stroke="hsl(var(--danger))" strokeWidth="0.1" strokeLinecap="round" />
            : <circle cx={end[0]} cy={end[1]} r="0.17" fill="none" stroke="hsl(var(--them))" strokeWidth="0.09" />}
        </g>
      ))}
    </svg>
  );
}
