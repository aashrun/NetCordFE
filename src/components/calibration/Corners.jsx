import { COURT_W, LINES, NET_Y } from '../court/CourtLines.jsx';
import { projectPoint, solveHomography } from '../../lib/homography.js';

const LIME = '#c6f432';
const SKY = '#7fd4ff';

const Line = ({ ends: [a, b], ...look }) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...look} />;

// The corners as handles to pull, and with all four of them the other lines of the court.
//   points: shares of the picture; rect: where the picture lies; onGrab(i): somebody takes hold of a corner
export default function Corners({ points, rect, onGrab }) {
  const toPx = ([x, y]) => [rect.left + x * rect.w, rect.top + y * rect.h];
  const H = points.length === 4 ? solveHomography(points) : null;
  const at = (x, y) => toPx(projectPoint(H, x, y));
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full">
      {points.length >= 2 && (
        <polygon
          points={points.map((p) => toPx(p).join(',')).join(' ')}
          fill={points.length === 4 ? `${LIME}14` : 'none'} stroke={LIME} strokeWidth="2"
          strokeDasharray={points.length === 4 ? 'none' : '5 4'}
        />
      )}
      {H && LINES.slice(4).map(([x1, y1, x2, y2], i) => <Line key={i} ends={[at(x1, y1), at(x2, y2)]} stroke={SKY} strokeWidth="1.3" />)}
      {H && <Line ends={[at(0, NET_Y), at(COURT_W, NET_Y)]} stroke="#fff" strokeWidth="1.5" strokeDasharray="6 4" />}
      {points.map((p, i) => {
        const [px, py] = toPx(p);
        return (
          <g key={i} className="pointer-events-auto" style={{ cursor: 'grab' }}>
            <circle
              cx={px} cy={py} r="22" fill="transparent"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => { e.stopPropagation(); onGrab(i); }}
            />
            <circle cx={px} cy={py} r="8" fill="none" stroke="#000" strokeWidth="5" pointerEvents="none" />
            <circle cx={px} cy={py} r="8" fill="none" stroke={LIME} strokeWidth="2.5" pointerEvents="none" />
            <circle cx={px} cy={py} r="1.6" fill={LIME} pointerEvents="none" />
          </g>
        );
      })}
    </svg>
  );
}
