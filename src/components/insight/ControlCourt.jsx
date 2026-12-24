import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from '../court/CourtLines.jsx';

const MID = COURT_W / 2;
const ROOM = 0.5;                                                  // m around the court that is still in the picture
const within = (v, most) => Math.min(Math.max(v, 0.15 - ROOM), most + ROOM - 0.15);

// One player on the court from above. On their own half: where they waited after a shot to the net,
// with the place behind the T. On the other half: where their shots went, with the middle; what went
// further out than the picture shows is at its edge.
export default function ControlCourt({ who, box, name, className }) {
  const colour = `hsl(var(--${who}))`;
  const down = who === 'you';                                    // you stand at the bottom
  const { from, to, wide, middle } = box.zone;
  const inside = ([x, y]) => Math.abs(x - MID) <= wide && Math.abs(y - NET_Y) >= from && Math.abs(y - NET_Y) <= to;
  const through = ([x]) => Math.abs(x - MID) <= middle;
  return (
    <svg viewBox={`${-ROOM} ${-ROOM} ${COURT_W + 2 * ROOM} ${COURT_L + 2 * ROOM}`} className={className} role="img" aria-label={`${name}: where they wait and where they play the shuttle`}>
      <CourtLines opacity={0.42} />
      <rect x={MID - wide} width={2 * wide} y={down ? NET_Y + from : NET_Y - to} height={to - from} fill={colour} fillOpacity="0.2" stroke={colour} strokeWidth="0.05" />
      <rect x={MID - middle} width={2 * middle} y={down ? 0 : NET_Y} height={NET_Y} fill={colour} fillOpacity="0.1" />
      <NetLine />
      {box.targets.map((p, i) => <circle key={`t${i}`} cx={within(p[0], COURT_W)} cy={within(p[1], COURT_L)} r="0.11" fill={through(p) ? colour : 'none'} stroke={colour} strokeWidth="0.05" />)}
      {box.places.map((p, i) => <rect key={`p${i}`} x={p[0] - 0.12} y={p[1] - 0.12} width="0.24" height="0.24" rx="0.05" fill={inside(p) ? colour : 'none'} stroke={colour} strokeWidth="0.05" />)}
    </svg>
  );
}
