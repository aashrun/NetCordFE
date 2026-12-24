import { COURT_L, COURT_W, LINES, NET_Y } from './CourtLines.jsx';

// The court the way a camera would see it from a given place. Worked out with
// the real sizes, so "too low" really looks the way too low looks.

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };

export function camera(from, to, fov, w, h) {
  const f = w / 2 / Math.tan((fov * Math.PI) / 360);
  const ahead = unit(sub(to, from));
  const right = unit(cross([0, 0, 1], ahead));
  const down = cross(right, ahead);                        // picture y grows downwards
  const depth = (p) => dot(sub(p, from), ahead);
  const at = (p) => {
    const d = sub(p, from);
    const z = Math.max(0.05, dot(d, ahead));
    return [w / 2 + (f * dot(d, right)) / z, h / 2 + (f * dot(d, down)) / z];
  };
  // a line, cut off where it goes behind the camera
  const line = (a, b) => {
    const [za, zb] = [depth(a), depth(b)];
    if (za < 0.1 && zb < 0.1) return null;
    const cut = (p, q, zp, zq) => p.map((v, i) => v + ((q[i] - v) * (0.1 - zp)) / (zq - zp));
    return [at(za < 0.1 ? cut(a, b, za, zb) : a), at(zb < 0.1 ? cut(b, a, zb, za) : b)];
  };
  return { at, line, depth, size: (p) => f / Math.max(0.05, depth(p)) };
}

export function Player({ cam, x, y, colour, tall = 1.75 }) {
  const [fx, fy] = cam.at([x, y, 0]);
  const s = Math.abs(cam.at([x, y, tall])[1] - fy);        // height in the picture
  return (
    <g transform={`translate(${fx} ${fy}) scale(${s})`} fill={`hsl(var(--${colour}))`}>
      <ellipse cx="0" cy="0.005" rx="0.2" ry="0.03" fill="#000" opacity="0.25" />
      <circle cx="0" cy="-0.92" r="0.075" />
      <path d="M-0.12,-0.81 q0.12,-0.05 0.24,0 l0.02,0.3 h-0.05 l0.05,0.5 h-0.1 l-0.04,-0.42 l-0.05,0.42 h-0.1 l0.05,-0.5 h-0.05 Z" />
      <path d="M0.11,-0.79 l0.15,-0.13 l0.05,-0.15" stroke={`hsl(var(--${colour}))`} strokeWidth="0.045" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="0.345" cy="-1.17" rx="0.05" ry="0.075" fill="none" stroke={`hsl(var(--${colour}))`} strokeWidth="0.02" transform="rotate(18 0.345 -1.17)" />
    </g>
  );
}

export default function CourtView({
  from = [3.05, 18.6, 3.2], to = [3.05, 6.4, 0.2], fov = 62, w = 320, h = 180, players = true, className, label,
}) {
  const cam = camera(from, to, fov, w, h);
  const floor = [[0, 0, 0], [COURT_W, 0, 0], [COURT_W, COURT_L, 0], [0, COURT_L, 0]];
  // the floor as a shape only works when all of it is in front of the camera
  const whole = floor.every((p) => cam.depth(p) > 0.1);
  const scale = w / 320;
  const net = [[-0.05, NET_Y, 0.79], [COURT_W + 0.05, NET_Y, 0.79], [COURT_W + 0.05, NET_Y, 1.55], [-0.05, NET_Y, 1.55]].map(cam.at);
  const posts = [-0.05, COURT_W + 0.05].map((x) => cam.line([x, NET_Y, 0], [x, NET_Y, 1.55]));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <clipPath id={`frame-${w}-${from.join('-')}`}><rect width={w} height={h} /></clipPath>
      <g clipPath={`url(#frame-${w}-${from.join('-')})`}>
        <rect width={w} height={h} fill="hsl(var(--muted))" />
        {whole && <polygon points={floor.map((p) => cam.at(p).join(',')).join(' ')} fill="hsl(var(--court))" />}
        <g stroke="hsl(var(--court-line))" strokeWidth={1.3 * scale} strokeLinecap="round">
          {LINES.map(([x1, y1, x2, y2], i) => {
            const l = cam.line([x1, y1, 0], [x2, y2, 0]);
            return l && <line key={i} x1={l[0][0]} y1={l[0][1]} x2={l[1][0]} y2={l[1][1]} />;
          })}
        </g>
        {players && <Player cam={cam} x={3.7} y={3.1} colour="them" />}
        <polygon points={net.map((p) => p.join(',')).join(' ')} fill="hsl(var(--foreground))" fillOpacity="0.13" />
        <line x1={net[3][0]} y1={net[3][1]} x2={net[2][0]} y2={net[2][1]} stroke="hsl(var(--foreground))" strokeWidth={2.2 * scale} />
        {posts.map((l, i) => l && <line key={i} x1={l[0][0]} y1={l[0][1]} x2={l[1][0]} y2={l[1][1]} stroke="hsl(var(--foreground))" strokeWidth={2 * scale} />)}
        {players && <Player cam={cam} x={2.5} y={10.4} colour="you" />}
      </g>
    </svg>
  );
}

// The places people really put a camera, and how each one works out.
export const VIEWS = {
  best: { from: [3.05, 18.2, 3.2], to: [3.05, 7.4, 0], fov: 62 },
  low: { from: [3.05, 17.2, 0.7], to: [3.05, 7, 0.9], fov: 66 },
  side: { from: [11.5, 14.5, 1.9], to: [2.6, 6.6, 0.4], fov: 60 },
  cut: { from: [3.05, 15.4, 2.2], to: [3.05, 5, 0.7], fov: 54 },
};
