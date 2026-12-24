import { CourtLines, NetLine } from '../court/CourtLines.jsx';
import { MODEL_CORNERS } from '../../lib/homography.js';

// Which corner comes next, on a small court.
export default function NextCorner({ index }) {
  return (
    <svg viewBox="-1.2 -1 8.5 15.4" className="h-24 w-auto shrink-0" aria-hidden="true">
      <CourtLines opacity={0.6} width={0.09} />
      <NetLine width={0.1} />
      {MODEL_CORNERS.map(([x, y], i) => (
        <circle
          key={i} cx={x} cy={y} r={i === index ? 0.85 : 0.5}
          className={i === index ? 'animate-pulse' : undefined}
          fill={i <= index ? 'hsl(var(--brand-ink))' : 'hsl(var(--background))'}
          stroke="hsl(var(--brand-ink))" strokeWidth="0.16"
        />
      ))}
    </svg>
  );
}
