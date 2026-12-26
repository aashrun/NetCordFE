import { useMemo, useRef } from 'react';
import Mannequin, { Shadow } from './Mannequin.jsx';
import Mark from './Mark.jsx';
import { camera } from '../court/CourtView.jsx';
import { P } from '../../lib/body.js';

const W = 640;
const AWAY = 5.4;             // m from the eye to the middle
const HIGH = 1.75;
const APART = 1.02;           // m from the middle to either body when they stand next to each other
const RACKET = 0.09;          // s around the hit in which we know where the racket is
const LONG = 0.9;             // m from the hand to the shuttle: further away the arm was only a smear in the video, and the hand is elsewhere

// One floor to stand on, with the way to the net.
function Floor({ cam, x, y }) {
  const ring = Array.from({ length: 36 }, (_, i) => cam.at([x + 0.98 * Math.cos((i * Math.PI) / 18), y + 0.98 * Math.sin((i * Math.PI) / 18), 0]).map((v) => v.toFixed(1)).join(','));
  const line = (...points) => points.map((p, i) => `${i ? 'L' : 'M'}${cam.at([x + p[0], y + p[1], 0]).map((v) => v.toFixed(1)).join(',')}`).join('');
  return (
    <>
      <path d={`M${ring.join('L')}Z`} fill="hsl(var(--court))" />
      <path d={line([0, -0.5], [0, -0.86]) + line([-0.09, -0.74], [0, -0.86], [0.09, -0.74])} fill="none" stroke="hsl(var(--court-line))" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

// The racket is only known at the hit: from the hand to the shuttle.
function Racket({ cam, hand, hit, t, colour }) {
  const seen = 1 - Math.abs(t) / RACKET;
  if (!hit || !hand || seen <= 0 || Math.hypot(...hit.map((v, i) => v - hand[i])) > LONG) return null;
  const [a, b] = [cam.at(hand), cam.at(hit)];
  const r = 0.115 * cam.size(hit);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const neck = [b[0] - ((b[0] - a[0]) * r * 1.2) / d, b[1] - ((b[1] - a[1]) * r * 1.2) / d];
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return (
    <g opacity={Math.min(1, 1.6 * seen)} fill="none" stroke={colour} strokeLinecap="round">
      <line x1={a[0]} y1={a[1]} x2={neck[0]} y2={neck[1]} strokeWidth="3" />
      <ellipse cx={b[0]} cy={b[1]} rx={r * 1.2} ry={r * 0.95} transform={`rotate(${turn} ${b[0]} ${b[1]})`} strokeWidth="2.6" fill={colour} fillOpacity="0.12" />
    </g>
  );
}

// bodies: [{ key, pose, hit, colour, name, marked }] around the hips at the hit; they stand next to each other, or on top of
// each other to compare. Drag to walk around them.
export default function Stage({ bodies, t, turn, onTurn, together = false, mark = null, height = 430, still = false, className }) {
  const drag = useRef(null);
  const cam = useMemo(() => camera([AWAY * Math.sin(turn), AWAY * Math.cos(turn), HIGH], [0, 0, still ? 0.86 : 1.12], still || (bodies.length > 1 && !together) ? 47 : 36, W, height), [turn, bodies.length, together, height, still]);
  const right = [Math.cos(turn), -Math.sin(turn)];                                    // to the right of whoever looks
  const hips = (b) => [0, 1].map((c) => (b.pose[P.hipL][c] + b.pose[P.hipR][c]) / 2);
  const placed = bodies.map((b, i) => {
    // next to each other, or on top: then the hips are in one place all the time, and only the posture differs
    const off = together || bodies.length < 2 ? 0 : (i - (bodies.length - 1) / 2) * 2 * APART;
    const floor = [right[0] * off, right[1] * off];
    // in a film they come running to the place of the hit; a still picture stands in the middle of its floor
    const [x, y] = together && i > 0 ? hips(bodies[0]).map((v, c) => v - hips(b)[c]) : floor.map((v, c) => v - (still && b.pose ? hips(b)[c] : 0));
    const move = (p) => p && [p[0] + x, p[1] + y, p[2]];
    return { ...b, floor, pose: b.pose?.map(move), hit: move(b.hit) };
  });
  const order = together ? [...placed].reverse() : placed;
  return (
    <svg
      viewBox={`0 0 ${W} ${height}`} className={`block w-full select-none ${still ? '' : 'cursor-grab touch-pan-y active:cursor-grabbing'} ${className || ''}`} role="img" aria-label={bodies.map((b) => b.name).join(' and ')}
      onPointerDown={still ? undefined : (e) => { drag.current = { x: e.clientX, turn }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={still ? undefined : (e) => { if (drag.current) onTurn(drag.current.turn - (e.clientX - drag.current.x) / 130); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
    >
      {(together ? placed.slice(0, 1) : placed).map((b) => <Floor key={b.key} cam={cam} x={b.floor[0]} y={b.floor[1]} />)}
      {order.map((b) => b.pose && (
        <g key={b.key}>
          <Shadow cam={cam} pose={b.pose} />
          <Mannequin cam={cam} pose={b.pose} colour={b.colour} marked={b.marked} edge="hsl(var(--stage))" ghost={together && b.key !== placed[0].key} />
          <Racket cam={cam} hand={b.pose[b.left ? 9 : 10]} hit={b.hit} t={t} colour="hsl(var(--foreground))" />
          {mark && !(together && b.key !== placed[0].key) && <Mark cam={cam} pose={b.pose} hit={b.hit} what={mark} said={b.said} left={b.left} />}
        </g>
      ))}
      {!together && placed.map((b) => {
        const [x] = cam.at([...b.floor, 0]);
        return <text key={b.key} x={x} y={height - (still ? 9 : 12)} textAnchor="middle" fontSize={still ? 27 : 17} fontWeight="700" fill="hsl(var(--foreground))">{b.name}</text>;
      })}
    </svg>
  );
}
