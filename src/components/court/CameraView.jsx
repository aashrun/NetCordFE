import { COURT_L, COURT_W, CourtLines, NET_Y, NetLine } from './CourtLines.jsx';

// Where the camera stood: from above, and under it from the side, on the same
// scale and in line with each other. Everything comes from the camera report
// (court.report) of the match, so this is the real place, not a sketch.

const NET_H = 1.55;
const BEST = 3;          // m, the height we recommend
const CORNERS = { 'far left': [0, 0], 'far right': [COURT_W, 0], 'near left': [0, COURT_L], 'near right': [COURT_W, COURT_L] };

export const metres = (v) => `${Number(v).toFixed(1).replace(/\.0$/, '')} m`;

function Camera({ x, y, angle, size }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`} fill="hsl(var(--foreground))">
      <path d="M0.4,-0.24 L0.95,-0.48 L0.95,0.48 L0.4,0.24 Z" />
      <rect x="-0.6" y="-0.38" width="1.06" height="0.76" rx="0.14" />
    </g>
  );
}

function Person({ x }) {
  return (
    <g fill="hsl(var(--foreground))" opacity="0.38">
      <circle cx={x} cy={-1.6} r={0.14} />
      <path d={`M${x - 0.21},-1.4 h0.42 l0.03,0.64 h-0.1 l-0.03,0.76 h-0.14 l-0.02,-0.6 h-0.02 l-0.02,0.6 h-0.14 l-0.03,-0.76 h-0.1 Z`} />
    </g>
  );
}

export default function CameraPlace({ report, className }) {
  const cam = report?.camera;
  if (cam?.x_m == null || !cam.sees || cam.height_m == null) return null;
  const { x_m: x, y_m: y, sees, height_m: high, to_court_m: gap } = cam;
  const hidden = (report.visible?.corners_hidden || []).filter((k) => CORNERS[k]);

  // u runs along the page: the court's length for a camera behind it, its width for one beside it
  const beside = Math.max(-x, x - COURT_W) > Math.max(-y, y - COURT_L);
  const [camU, camV] = beside ? [x, y] : [y, -x];
  const [lenU, v0, v1] = beside ? [COURT_W, 0, COURT_L] : [COURT_L, -COURT_W, 0];
  const right = camU > lenU / 2;
  const edge = right ? lenU : 0;                    // the end of the court next to the camera

  const u0 = Math.min(0, camU) - 1;
  const u1 = Math.max(lenU, camU) + 1;
  const wide = Math.max(u1 - u0 + 1.6, 15);
  const s = wide / 20;                              // text and marks keep their size on the page
  const left = right ? u0 : u0 - 1.6;
  const top = Math.min(v0, camV) - 0.9;
  const bottom = Math.max(v1, camV) + 0.9;

  const better = high < 2.4 && (report.tips || []).some((t) => /higher/i.test(t));
  const tall = Math.max(high, better ? BEST + 0.35 : 0, 2.4) + 0.5 * s;
  const ground = bottom + tall + 0.5 * s;           // where the floor lies in the side view
  const end = ground + 1.75 * s;

  const far = 5 * wide;
  const mid = [sees[0][0] + sees[1][0], sees[0][1] + sees[1][1]];
  const look = (Math.atan2(mid[1], mid[0]) * 180) / Math.PI;
  const down = (Math.atan2(high, Math.abs(camU - lenU / 2)) * 180) / Math.PI;
  const text = { fontSize: 0.72 * s, fontWeight: 700 };

  return (
    <svg
      viewBox={`${left} ${top} ${wide} ${end - top}`} className={className} role="img"
      aria-label={`The camera stood ${metres(high)} high and ${metres(gap)} from the court, ${cam.place}.`}
    >
      <clipPath id="above"><rect x={left} y={top} width={wide} height={bottom - top} /></clipPath>
      <g clipPath="url(#above)">
        <g transform={beside ? undefined : 'rotate(-90)'}>
          <CourtLines width={0.05 * Math.max(1, s)} opacity={0.5} />
          <polygon
            fill="hsl(var(--you))" fillOpacity="0.14"
            points={`${x},${y} ${x + sees[0][0] * far},${y + sees[0][1] * far} ${x + sees[1][0] * far},${y + sees[1][1] * far}`}
          />
          {sees.map((d, i) => (
            <line key={i} x1={x} y1={y} x2={x + d[0] * far} y2={y + d[1] * far} stroke="hsl(var(--you))" strokeOpacity="0.55" strokeWidth={0.05 * s} />
          ))}
          <NetLine width={0.08 * Math.max(1, s)} />
          {hidden.map((k) => (
            <circle key={k} cx={CORNERS[k][0]} cy={CORNERS[k][1]} r={0.32 * s} fill="hsl(var(--background))" stroke="hsl(var(--warning))" strokeWidth={0.11 * s} />
          ))}
          <Camera x={x} y={y} angle={look} size={0.8 * s} />
        </g>
      </g>

      <g transform={`translate(0 ${ground})`}>
        <polygon fill="hsl(var(--you))" fillOpacity="0.14" points={`${camU},${-high} 0,0 ${lenU},0`} />
        <line x1={left} x2={left + wide} y1="0" y2="0" stroke="hsl(var(--court-line))" strokeOpacity="0.45" strokeWidth={0.05 * s} />
        <line x1="0" x2={lenU} y1="0" y2="0" stroke="hsl(var(--foreground))" strokeWidth={0.13 * s} />
        {beside
          ? <rect x="0" y={-NET_H} width={COURT_W} height={0.77} fill="hsl(var(--foreground))" fillOpacity="0.2" />
          : <line x1={NET_Y} x2={NET_Y} y1="0" y2={-NET_H} stroke="hsl(var(--foreground))" strokeWidth={0.09 * s} />}
        <Person x={lenU * 0.25} />
        <Person x={lenU * 0.75} />
        <line x1={camU} x2={camU} y1="0" y2={-high} stroke="hsl(var(--foreground))" strokeWidth={0.06 * s} />
        {better && (
          <g fill="none" stroke="hsl(var(--warning))" strokeWidth={0.06 * s}>
            <line x1={camU} x2={camU} y1={-high - 0.5 * s} y2={-BEST + 0.4 * s} strokeDasharray={`${0.16 * s} ${0.13 * s}`} />
            <rect x={camU - 0.48 * s} y={-BEST - 0.3 * s} width={0.96 * s} height={0.6 * s} rx={0.12 * s} strokeDasharray={`${0.16 * s} ${0.13 * s}`} />
            <text x={right ? camU - 0.8 * s : camU + 0.8 * s} y={-BEST + 0.25 * s} textAnchor={right ? 'end' : 'start'} {...text} stroke="none" fill="hsl(var(--warning))">better</text>
          </g>
        )}
        <Camera x={camU} y={-high} angle={right ? 180 - Math.min(40, down) : Math.min(40, down)} size={0.62 * s} />
        <text x={right ? camU + 0.62 * s : camU - 0.62 * s} y={-high / 2 + 0.26 * s} textAnchor={right ? 'start' : 'end'} {...text} fill="hsl(var(--foreground))">{metres(high)}</text>
        {gap >= 0.3 && (
          <g stroke="hsl(var(--muted-foreground))" strokeWidth={0.05 * s}>
            <line x1={edge} x2={camU} y1={0.5 * s} y2={0.5 * s} />
            <line x1={edge} x2={edge} y1={0.32 * s} y2={0.68 * s} />
            <line x1={camU} x2={camU} y1={0.32 * s} y2={0.68 * s} />
            <text x={(edge + camU) / 2} y={1.42 * s} textAnchor="middle" {...text} stroke="none" fill="hsl(var(--foreground))">{metres(gap)}</text>
          </g>
        )}
        <text x={lenU / 2} y={1.42 * s} textAnchor="middle" fontSize={0.66 * s} fontWeight="500" fill="hsl(var(--muted-foreground))">court</text>
      </g>
    </svg>
  );
}
