import { P } from '../../lib/body.js';

// What a number means, drawn on the body: the angle of an elbow, the height of a hit, the length of a lunge.
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

export default function Mark({ cam, pose, hit, what, said, left = false }) {
  const s = (name) => pose[P[`${name}${left ? 'L' : 'R'}`]];                           // the racket side
  const o = (name) => pose[P[`${name}${left ? 'R' : 'L'}`]];                           // the other side
  const at = (p) => cam.at(p).map((v) => +v.toFixed(1));
  const lines = [];
  let label = null;
  const line = (...points) => lines.push(points.map((p, i) => `${i ? 'L' : 'M'}${at(p).join(',')}`).join(''));
  const [neck, hips] = [mid(pose[P.shoulderL], pose[P.shoulderR]), mid(pose[P.hipL], pose[P.hipR])];

  if (what === 'high' && hit) {
    line([hit[0], hit[1], 0], hit);
    label = [hit[0], hit[1], hit[2] / 2];
  } else if (what === 'arm') {
    const [a, b, c] = [s('shoulder'), s('elbow'), s('wrist')];
    const part = (p, q, m) => { const d = Math.hypot(...p.map((v, i) => q[i] - v)) || 1; return p.map((v, i) => v + ((q[i] - v) / d) * m); };
    const [u, w] = [part(b, a, 0.17), part(b, c, 0.17)];
    line(u, part(b, mid(u, w), 0.19), w);
    label = [b[0], b[1], b[2] - 0.26];
  } else if (what === 'front' && hit) {
    line([neck[0], neck[1], hit[2]], [neck[0], hit[1], hit[2]]);
    line(neck, [neck[0], neck[1], hit[2] + 0.06]);
    label = [neck[0], (neck[1] + hit[1]) / 2, hit[2] + 0.2];
  } else if (what === 'turn') {
    const [a, b] = [o('shoulder'), s('shoulder')];
    line(a.map((v, i) => v - 0.6 * (b[i] - v)), b.map((v, i) => v + 0.6 * (v - a[i])));
    label = [neck[0], neck[1], neck[2] + 0.62];
  } else if (what === 'lunge' || what === 'wide') {
    line([...pose[P.ankleL].slice(0, 2), 0.03], [...pose[P.ankleR].slice(0, 2), 0.03]);
    const m = mid(pose[P.ankleL], pose[P.ankleR]);
    label = [m[0], m[1], -0.12];
  } else if (what === 'knee') {
    const k = s('knee');
    line(k, [k[0], k[1], 0]);
  } else if (what === 'trunk') {
    line(hips, [hips[0], hips[1], hips[2] + 0.7]);
    line(hips, neck.map((v, i) => hips[i] + 1.25 * (v - hips[i])));
    label = [neck[0], neck[1], neck[2] + 0.55];
  } else if (what === 'hand') {
    const w = s('wrist');
    line([w[0], w[1], 0], w);
  } else if (what === 'low') {
    line([hips[0], hips[1], 0], hips);
  }
  const spot = label && said ? at(label) : null;
  return (
    <g>
      {lines.map((d, i) => (
        <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke="hsl(var(--stage))" strokeWidth="6" strokeOpacity="0.75" />
          <path d={d} stroke="hsl(var(--warning))" strokeWidth="2.8" strokeDasharray="7 5" />
        </g>
      ))}
      {spot && (
        <g transform={`translate(${spot[0]} ${spot[1]})`}>
          <rect x={-(said.length * 5.2 + 11)} y="-14" width={said.length * 10.4 + 22} height="28" rx="14" fill="hsl(var(--warning))" />
          <text textAnchor="middle" y="6" fontSize="16.5" fontWeight="800" fill="hsl(var(--background))">{said}</text>
        </g>
      )}
    </g>
  );
}
