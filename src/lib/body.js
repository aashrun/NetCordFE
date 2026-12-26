// Bodies in 3D: both players of a rally (bodies/<rally>.json, NetCordML/body/shown.py) and how the best of the
// world do it (public/best.json, NetCordML/lab/examples.py). 23 points per body, metres, z up.
import { COURT_L, COURT_W } from '../components/court/CourtLines.jsx';

const NOT_SEEN = -32768;
const POINTS = 23;
export const P = {
  nose: 0, earL: 3, earR: 4, shoulderL: 5, shoulderR: 6, elbowL: 7, elbowR: 8, wristL: 9, wristR: 10, hipL: 11, hipR: 12, kneeL: 13, kneeR: 14, ankleL: 15, ankleR: 16,
  toeL: 17, heelL: 19, toeR: 20, heelR: 22,
};
const MIRROR = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 20, 21, 22, 17, 18, 19];

function int16(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}

const kept = new Map();
function once(url, read) {
  if (!kept.has(url)) {
    kept.set(url, fetch(url).then((r) => (r.ok ? r.json() : null)).then((d) => d && read(d)).catch(() => { kept.delete(url); return null; }));
  }
  return kept.get(url);
}

export const loadBodies = (url) => once(url, (d) => ({ ...d, near: int16(d.near), far: int16(d.far) }));
export const loadBest = () => once('/best.json', (d) => ({
  ...d, kinds: Object.fromEntries(Object.entries(d.kinds).map(([k, v]) => [k, { ...v, x: int16(v.x) }])),
}));

const row = (list, i, by) => {
  const at = i * POINTS * 3;
  if (list[at] === NOT_SEEN) return null;
  return Array.from({ length: POINTS }, (_, k) => [list[at + 3 * k] * by, list[at + 3 * k + 1] * by, list[at + 3 * k + 2] * by]);
};
const blend = (a, b, w) => a.map((p, k) => p.map((v, c) => v + (b[k][c] - v) * w));

// One body at a moment between two rows, or null where it was not seen.
function between(list, n, at, by) {
  if (!(at >= -0.5) || at > n - 0.5) return null;
  const i = Math.max(0, Math.min(n - 1, Math.floor(at)));
  const j = Math.min(n - 1, i + 1);
  const [a, b] = [row(list, i, by), row(list, j, by)];
  if (!a || !b) return at - i < 0.5 ? a : b;
  return blend(a, b, Math.min(1, Math.max(0, at - i)));
}

const spin = (p) => [COURT_W - p[0], COURT_L - p[1], p[2]];
export const mirrored = (pose) => MIRROR.map((k) => [-pose[k][0], pose[k][1], pose[k][2]]);

// side: 'near' | 'far', a person of the match; `turned`: seen by the far one, who then plays on the near half (as in lib/book.js)
export function bodyAt(film, side, sec, turned) {
  const pose = between(film[side], film.n, (sec * film.fps - film.from) / film.every, 0.01);
  return pose && turned ? pose.map(spin) : pose;
}

// t: s from the hit; tall: m, the height it is shown at. From the hips at the hit, playing towards smaller y.
export const bestAt = (best, kind, t, tall) => between(best.kinds[kind].x, best.n, t * best.hz - best.from, tall / best.unit);
export const bestHit = (best, kind, tall) => best.kinds[kind].hit?.map((v) => v * tall) || null;

// The example that belongs to a stroke of the book.
export function kindOf(stroke) {
  if (!stroke || /serve/.test(stroke.kind)) return null;
  if (stroke.overhead) {
    if (stroke.hand !== 'forehand' || !['clear', 'drop', 'smash'].includes(stroke.kind)) return null;
    return `${stroke.kind}${stroke.round ? '-round' : ''}`;
  }
  if (['net_shot', 'cross_net'].includes(stroke.kind)) return `net-${stroke.hand}`;
  return ['lift', 'push'].includes(stroke.kind) ? `lift-${stroke.hand}` : null;
}
