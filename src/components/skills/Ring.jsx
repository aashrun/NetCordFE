import { TONE, grade } from '../../lib/skills.js';

const BEST = 73;              // the middle of the world's best (NetCordML/skills/measure.py)
const [FROM, TURN] = [135, 270];
const on = (r, deg) => [50 + r * Math.cos((deg * Math.PI) / 180), 50 + r * Math.sin((deg * Math.PI) / 180)].map((v) => v.toFixed(2)).join(',');
const arc = (r, a, b) => `M${on(r, a)}A${r},${r} 0 ${b - a > 180 ? 1 : 0} 1 ${on(r, b)}`;

// A skill from 0 to 100 as a ring. The notch is where the middle of the world's best is. Without a number the ring is dashed.
export default function Ring({ points, size = 96, children }) {
  const { tone } = grade(points);
  const at = (p) => FROM + (TURN * Math.max(0, Math.min(100, p))) / 100;
  return (
    <svg viewBox="0 0 100 92" width={size} height={size * 0.92} className="shrink-0" aria-hidden="true">
      <path d={arc(42, FROM, FROM + TURN)} fill="none" stroke="hsl(var(--border))" strokeWidth="8" strokeLinecap="round" strokeDasharray={points == null ? '1 12' : undefined} />
      {points != null && (
        <>
          <path d={arc(42, FROM, Math.max(FROM + 1, at(points)))} fill="none" stroke={TONE[tone].line} strokeWidth="8" strokeLinecap="round" />
          <path d={`M${on(35, at(BEST))}L${on(49, at(BEST))}`} stroke="hsl(var(--background))" strokeWidth="6" />
          <path d={`M${on(35.5, at(BEST))}L${on(48.5, at(BEST))}`} stroke="hsl(var(--foreground))" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {children || <text x="50" y="59" textAnchor="middle" fontSize="27" fontWeight="700" className="numbers" fill="hsl(var(--foreground))">{points ?? '–'}</text>}
    </svg>
  );
}
