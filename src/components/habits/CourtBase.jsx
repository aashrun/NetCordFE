// The place somebody waits at (filled), and where the professionals wait (dashed).
export default function CourtBase({ movement, side, reference, colour }) {
  // Own half, net at the top. x: -3.05..3.05 m, depth 0..6.7 m.
  const W = 220;
  const H = 240;
  const sx = (lat) => W / 2 + (lat / 3.05) * (W / 2 - 10);
  const sy = (d) => 10 + (d / 6.7) * (H - 20);
  const base = movement?.base;
  const ref = reference?.[`movement_${side}`];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[240px] w-[220px] shrink-0 rounded-md bg-surface">
      <rect x={sx(-3.05)} y={sy(0)} width={sx(3.05) - sx(-3.05)} height={sy(6.7) - sy(0)} fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
      <line x1={sx(-3.05)} y1={sy(1.98)} x2={sx(3.05)} y2={sy(1.98)} stroke="hsl(var(--border))" />
      <line x1={sx(-3.05)} y1={sy(5.94)} x2={sx(3.05)} y2={sy(5.94)} stroke="hsl(var(--border))" />
      <line x1={sx(0)} y1={sy(1.98)} x2={sx(0)} y2={sy(6.7)} stroke="hsl(var(--border))" />
      <line x1={sx(-2.59)} y1={sy(0)} x2={sx(-2.59)} y2={sy(6.7)} stroke="hsl(var(--border))" strokeDasharray="3 3" />
      <line x1={sx(2.59)} y1={sy(0)} x2={sx(2.59)} y2={sy(6.7)} stroke="hsl(var(--border))" strokeDasharray="3 3" />
      <text x={W / 2} y={8} textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">NET</text>
      {ref?.baseDepth != null && (
        <circle cx={sx(ref.baseLateral || 0)} cy={sy(ref.baseDepth)} r="7" fill="none" stroke="hsl(var(--muted-foreground))" strokeDasharray="2 2" />
      )}
      {base && <circle cx={sx(base.lateralM)} cy={sy(base.depthFromNetM)} r="7" fill={`hsl(var(--${colour}))`} />}
    </svg>
  );
}
