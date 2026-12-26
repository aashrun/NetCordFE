import { P } from '../../lib/body.js';

// A body the way an artist's wooden figure looks: every limb a piece of its own, thick where a limb is thick. Limbs that
// are nearer to the eye lie on top. `cam`: camera() of court/CourtView.jsx.

const mid = (a, b, w = 0.5) => a.map((v, i) => v + (b[i] - v) * w);
const beyond = (a, b, m) => { const d = Math.hypot(...b.map((v, i) => v - a[i])) || 1; return b.map((v, i) => v + ((v - a[i]) / d) * m); };

// [name, from, to, m thick at either end]
const LIMBS = [
  ['upperArmL', P.shoulderL, P.elbowL, 0.05, 0.041], ['foreArmL', P.elbowL, P.wristL, 0.041, 0.028],
  ['upperArmR', P.shoulderR, P.elbowR, 0.05, 0.041], ['foreArmR', P.elbowR, P.wristR, 0.041, 0.028],
  ['thighL', P.hipL, P.kneeL, 0.083, 0.058], ['shinL', P.kneeL, P.ankleL, 0.056, 0.036],
  ['thighR', P.hipR, P.kneeR, 0.083, 0.058], ['shinR', P.kneeR, P.ankleR, 0.056, 0.036],
  ['footL', P.heelL, P.toeL, 0.036, 0.03], ['footR', P.heelR, P.toeR, 0.036, 0.03],
];

// Two circles and the lines that touch both.
function capsule([x1, y1], r1, [x2, y2], r2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const n = (v) => v.toFixed(1);
  if (d <= Math.abs(r1 - r2) + 0.01) {
    const [x, y, r] = r1 > r2 ? [x1, y1, r1] : [x2, y2, r2];
    return `M${n(x - r)},${n(y)}a${n(r)},${n(r)} 0 1 0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1 0 ${n(-2 * r)},0Z`;
  }
  const a = Math.atan2(y2 - y1, x2 - x1);
  const b = Math.acos((r1 - r2) / d);
  const at = (x, y, r, q) => `${n(x + r * Math.cos(q))},${n(y + r * Math.sin(q))}`;
  return `M${at(x1, y1, r1, a + b)}L${at(x2, y2, r2, a + b)}A${n(r2)},${n(r2)} 0 ${b > Math.PI / 2 ? 1 : 0} 0 ${at(x2, y2, r2, a - b)}L${at(x1, y1, r1, a - b)}A${n(r1)},${n(r1)} 0 ${b < Math.PI / 2 ? 1 : 0} 0 ${at(x1, y1, r1, a + b)}Z`;
}

function pieces(cam, x) {
  const seen = (p) => ({ at: cam.at(p), far: cam.depth(p), px: cam.size(p) });
  const out = LIMBS.map(([key, i, j, r1, r2]) => {
    const [a, b] = [seen(x[i]), seen(x[j])];
    return { key, far: (a.far + b.far) / 2, d: capsule(a.at, r1 * a.px, b.at, r2 * b.px) };
  });
  for (const side of ['L', 'R']) {                        // a hand, a little further than the wrist
    const [e, w] = [x[P[`elbow${side}`]], x[P[`wrist${side}`]]];
    const [a, b] = [seen(w), seen(beyond(e, w, 0.09))];
    out.push({ key: `hand${side}`, far: b.far - 0.02, d: capsule(a.at, 0.03 * a.px, b.at, 0.038 * b.px) });
  }
  const [neck, hips] = [mid(x[P.shoulderL], x[P.shoulderR]), mid(x[P.hipL], x[P.hipR])];
  const chest = mid(neck, hips, 0.12);
  const belly = mid(neck, hips, 0.62);
  const wide = (a, b, w) => [mid(a, b, w), mid(a, b, 1 - w)];
  const [cl, cr] = wide(x[P.shoulderL], x[P.shoulderR], 0.1).map((p) => mid(p, chest, 0.12));
  const [bl, br] = wide(mid(x[P.shoulderL], x[P.hipL], 0.62), mid(x[P.shoulderR], x[P.hipR], 0.62), 0.14);
  const [hl, hr] = wide(x[P.hipL], x[P.hipR], 0.02);
  const trunk = [cl, cr, br, hr, hl, bl].map(seen);
  const middle = seen(belly);
  out.push({ key: 'trunk', far: middle.far - 0.02, round: 0.19 * middle.px, d: `M${trunk.map((q) => q.at.map((v) => v.toFixed(1)).join(',')).join('L')}Z` });
  const head = mid(x[P.earL], x[P.earR]);
  const [n0, n1, h] = [seen(neck), seen(mid(neck, head, 0.8)), seen([head[0], head[1], head[2] + 0.03])];
  out.push({ key: 'neck', far: n0.far + 0.01, d: capsule(n0.at, 0.05 * n0.px, n1.at, 0.045 * n1.px) });
  out.push({ key: 'head', far: h.far - 0.05, circle: [...h.at, 0.112 * h.px] });
  return out.sort((a, b) => b.far - a.far);
}

// colour: a CSS colour; marked: names of limbs in another colour; ghost: see-through, for somebody who stands behind.
export default function Mannequin({ cam, pose, colour, edge = 'hsl(var(--background))', marked = [], mark = 'hsl(var(--warning))', ghost = false }) {
  const all = pieces(cam, pose);
  const [near, far] = [all.at(-1).far, all[0].far];
  const line = Math.max(0.8, 0.012 * cam.size(mid(pose[P.hipL], pose[P.hipR])));
  return (
    <g opacity={ghost ? 0.45 : 1} strokeLinejoin="round">
      {all.map((s) => {
        const back = far - near > 0.05 ? (s.far - near) / (far - near) : 0;               // 0: in front, 1: at the back
        const fill = `color-mix(in oklab, ${marked.includes(s.key) ? mark : colour} ${Math.round(100 - 38 * back)}%, black)`;
        if (s.circle) return <circle key={s.key} cx={s.circle[0]} cy={s.circle[1]} r={s.circle[2]} fill={fill} stroke={edge} strokeWidth={line} />;
        if (s.round) {
          return (
            <g key={s.key}>
              <path d={s.d} fill={edge} stroke={edge} strokeWidth={s.round + 2 * line} />
              <path d={s.d} fill={fill} stroke={fill} strokeWidth={s.round} />
            </g>
          );
        }
        return <path key={s.key} d={s.d} fill={fill} stroke={edge} strokeWidth={line} />;
      })}
    </g>
  );
}

// The shadow under a body: a soft spot on the floor that shrinks when somebody jumps.
export function Shadow({ cam, pose }) {
  const [x, y] = mid(mid(pose[P.ankleL], pose[P.ankleR]), mid(pose[P.hipL], pose[P.hipR]), 0.4);
  const low = Math.min(...[P.toeL, P.toeR, P.heelL, P.heelR].map((k) => pose[k][2]));
  const apart = Math.hypot(pose[P.ankleL][0] - pose[P.ankleR][0], pose[P.ankleL][1] - pose[P.ankleR][1]);
  const r = 0.26 + 0.3 * apart;
  const ring = Array.from({ length: 20 }, (_, i) => cam.at([x + r * Math.cos((i * Math.PI) / 10), y + r * Math.sin((i * Math.PI) / 10), 0]).map((v) => v.toFixed(1)).join(','));
  return <path d={`M${ring.join('L')}Z`} fill="#000" opacity={Math.max(0.08, 0.26 - 0.5 * Math.max(0, low))} />;
}
