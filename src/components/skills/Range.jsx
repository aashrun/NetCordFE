import { TONE } from '../../lib/skills.js';

// Where a number lies next to the best of the world: the band is where most of them are, the dot is the player. To the right is
// better; the thin line through the dot says how sure the number is.
export default function Range({ row, tone = 'none', className }) {
  const { value, low, high, off, better } = row;
  const wide = Math.max(high - low, Math.abs(high) * 0.04, 1e-6);
  let [from, to] = [Math.min(low - 1.1 * wide, value - 0.35 * wide), Math.max(high + 0.7 * wide, value + 0.35 * wide)];
  if (better < 0) [from, to] = [Math.min(low - 0.7 * wide, value - 0.35 * wide), Math.max(high + 1.1 * wide, value + 0.35 * wide)];
  const at = (v) => { const x = Math.max(0, Math.min(1, (v - from) / (to - from))); return 100 * (better < 0 ? 1 - x : x); };
  const band = [at(low), at(high)].sort((a, b) => a - b);
  const error = [at(value - off), at(value + off)].sort((a, b) => a - b);
  return (
    <div className={`relative h-7 ${className || ''}`} aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-foreground/10" />
      <div className="absolute top-1/2 h-3.5 -translate-y-1/2 rounded-[4px] bg-best/70" style={{ left: `${band[0]}%`, width: `${band[1] - band[0]}%` }} />
      <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-foreground/70" style={{ left: `${error[0]}%`, width: `${error[1] - error[0]}%` }} />
      <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background" style={{ left: `${at(value)}%`, background: TONE[tone].line }} />
    </div>
  );
}
