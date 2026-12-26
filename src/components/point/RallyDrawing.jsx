import { useMemo, useRef, useState } from 'react';
import Mannequin, { Shadow } from '../body/Mannequin.jsx';
import { camera, Player } from '../court/CourtView.jsx';
import { COURT_L, COURT_W, LINES, NET_Y } from '../court/CourtLines.jsx';
import { P, bodyAt } from '../../lib/body.js';
import { path } from '../../lib/flight.js';
import { useFilm } from '../../lib/useStroke.js';
import { useVideoTime } from '../../lib/useVideoTime.js';

const W = 680;
const H = 440;
const FAR = 23;              // m from the middle of the court to the eye: near enough, and the whole court fits from every side
const HIGH = 9.5;            // m
const START = 0.62;          // rad: a little from the side, so that a high shot looks high
const COLOUR = { you: 'hsl(var(--you))', them: 'hsl(var(--them))' };

const eye = (turn) => camera(
  [COURT_W / 2 + FAR * Math.sin(turn), NET_Y + FAR * Math.cos(turn), HIGH], [COURT_W / 2, NET_Y, 1.6], 40, W, H
);
const line = (cam, points) => points.map((p, i) => `${i ? 'L' : 'M'}${cam.at(p).map((v) => v.toFixed(1)).join(',')}`).join('');
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function Court({ cam }) {
  const floor = [[0, 0, 0], [COURT_W, 0, 0], [COURT_W, COURT_L, 0], [0, COURT_L, 0]];
  const net = [[-0.05, NET_Y, 0.79], [COURT_W + 0.05, NET_Y, 0.79], [COURT_W + 0.05, NET_Y, 1.55], [-0.05, NET_Y, 1.55]];
  return (
    <>
      <path d={`${line(cam, floor)}Z`} fill="hsl(var(--court))" />
      <path d={LINES.map(([x1, y1, x2, y2]) => line(cam, [[x1, y1, 0], [x2, y2, 0]])).join('')} stroke="hsl(var(--court-line))" strokeOpacity="0.6" strokeWidth="1.3" fill="none" />
      <path d={`${line(cam, net)}Z`} fill="hsl(var(--foreground))" fillOpacity="0.1" />
      <path d={line(cam, [net[3], net[2]])} stroke="hsl(var(--foreground))" strokeWidth="2" />
      <path d={[net[0][0], net[1][0]].map((x) => line(cam, [[x, NET_Y, 0], [x, NET_Y, 1.55]])).join('')} stroke="hsl(var(--foreground))" strokeWidth="2" />
    </>
  );
}

// Where both stand while stroke i is on its way: from where they were to where they are at the next one.
function places(strokes, i, k) {
  const s = strokes[i];
  const next = strokes[i + 1];
  const after = next && (next.by === s.by ? [next.stand, next.other] : [next.other, next.stand]);
  const here = s.stand && (after?.[0] ? mix(s.stand, after[0], k) : s.stand);
  const there = s.other && (after?.[1] ? mix(s.other, after[1], k) : s.other);
  return s.by === 'you' ? { you: here, them: there } : { you: there, them: here };
}

// The whole rally in the air, worked out from the video, with both players as they moved. It runs along with
// the video; drag it to look from another side. `show`: the stroke somebody points at.
export default function RallyDrawing({ match, point, video, fps, show = null }) {
  const [turn, setTurn] = useState(START);
  const drag = useRef(null);
  const cam = useMemo(() => eye(turn), [turn]);
  const { strokes, ending } = point;
  const film = useFilm(match, point.id);
  const ways = useMemo(() => strokes.map((s) => s.flights.flatMap((f) => path(f, fps))), [strokes, fps]);
  const lines = useMemo(() => ways.map((w) => line(cam, w)), [ways, cam]);
  // no more air above the court than this rally needs
  const top = useMemo(() => Math.max(0, Math.min(120, eye(0).at([COURT_W / 2, NET_Y, Math.max(2, ...ways.flat().map((p) => p[2]))])[1] - 45)), [ways]);
  const last = strokes.length - 1;

  // The moment of the video, picture by picture; the stroke that is in the air then, and how far it has come.
  const sec = useVideoTime(video, (t) => (!strokes.length || t < strokes[0].t - 0.02 || t > point.endSec + 0.8 ? null : Math.round(t * 30) / 30));
  if (!strokes.length) return null;

  const now = show ?? (sec == null ? null : Math.max(0, strokes.findLastIndex((s) => s.t <= sec + 0.02)));
  const k = show != null || sec == null ? 0 : Math.min(0.999, Math.max(0, (sec - strokes[now].t) / Math.max(0.1, strokes[now].sec)));
  const way = now != null ? ways[now] : null;
  const shuttle = show == null && way?.length ? way[Math.min(way.length - 1, Math.round(k * (way.length - 1)))] : null;
  const stand = places(strokes, now ?? last, k);
  const land = ending.land && [ending.land[0], ending.land[1], 0];
  const cross = land && cam.at(land);
  const far = match.playerSide === 'far';
  const when = show == null && sec != null ? sec : strokes[now ?? last].t;
  const people = ['you', 'them'].map((who) => {
    const pose = film ? bodyAt(film, (who === 'you') === far ? 'far' : 'near', when, far) : null;
    return { who, pose, at: pose ? [(pose[P.hipL][0] + pose[P.hipR][0]) / 2, (pose[P.hipL][1] + pose[P.hipR][1]) / 2] : stand[who] };
  }).filter((p) => p.at).sort((a, b) => cam.depth([...b.at, 0]) - cam.depth([...a.at, 0]));

  return (
    <svg
      viewBox={`0 ${top} ${W} ${H - top}`} className="block w-full cursor-grab touch-pan-y select-none rounded-xl bg-muted/50 active:cursor-grabbing" role="img"
      aria-label={`The rally from above: ${strokes.length} strokes`}
      onPointerDown={(e) => { drag.current = { x: e.clientX, turn }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) setTurn(drag.current.turn - (e.clientX - drag.current.x) / 160); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
    >
      <Court cam={cam} />
      {lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={COLOUR[strokes[i].by]} strokeWidth={now == null && i === last ? 2.6 : 1.5} strokeLinecap="round" opacity={now == null ? (i === last ? 1 : 0.4) : i < now ? 0.32 : i > now ? 0.08 : 0} />
      ))}
      {people.map(({ who, pose, at }) => (pose
        ? <g key={who}><Shadow cam={cam} pose={pose} /><Mannequin cam={cam} pose={pose} colour={COLOUR[who]} /></g>
        : <Player key={who} cam={cam} x={at[0]} y={at[1]} colour={who} />))}
      {(now == null || now === last) && cross && (
        <path d={`M${cross[0] - 6},${cross[1] - 4}l12,8m0,-8l-12,8`} stroke={ending.mistake ? 'hsl(var(--danger))' : 'hsl(var(--foreground))'} strokeWidth="2.6" strokeLinecap="round" />
      )}
      {way?.length > 0 && (
        <>
          <path d={line(cam, way.map(([x, y]) => [x, y, 0]))} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="2.2" strokeLinecap="round" />
          <path d={lines[now]} fill="none" stroke={COLOUR[strokes[now].by]} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx={cam.at(way[0])[0]} cy={cam.at(way[0])[1]} r="4.5" fill={COLOUR[strokes[now].by]} />
        </>
      )}
      {shuttle && <circle cx={cam.at(shuttle)[0]} cy={cam.at(shuttle)[1]} r="5.5" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="2.4" />}
    </svg>
  );
}
