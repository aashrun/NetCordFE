import { useEffect, useMemo, useRef, useState } from 'react';
import { about, strokeName } from '../../lib/book.js';

// What NetCord sees, drawn on top of the video while it plays: the court lines
// and the net it found, both players and the shuttle. The numbers come from
// live.json (NetCordML/services/live_view.py), the same ones the report uses. After a hit the name of
// the stroke stands above the player for a moment.

const BODY = [[1, 3], [3, 5], [2, 4], [4, 6], [1, 2], [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]];  // shoulders to ankles; 0 is the nose
export const COURT_FOUND = '#ff9d4d';
const TRAIL = 9;            // samples behind the shuttle
const NAMED = 1.1;          // s for which a stroke is named

function numbers(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}

async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('no drawing');
  const d = await res.json();
  return { ...d, near: numbers(d.near), far: numbers(d.far), shuttle: numbers(d.shuttle), court: { ...d.court, data: numbers(d.court.data) } };
}

// The two samples around a moment and how far we are between them.
const around = (at, last) => {
  const a = Math.max(0, Math.min(last, Math.floor(at)));
  return [a, Math.min(last, a + 1), Math.min(1, Math.max(0, at - a))];
};

// Point k of sample a (moving on to sample b), in pixels; null when there is none.
function pointAt(list, per, a, b, w, k, empty, sx, sy) {
  const i = (a * per + k) * 2;
  const j = (b * per + k) * 2;
  const here = list[i] !== empty;
  const there = list[j] !== empty;
  if (!here && !there) return null;
  if (!there || !here) {
    if ((here ? w : 1 - w) > 0.5 && a !== b) return null;
    const o = here ? i : j;
    return [list[o] * sx, list[o + 1] * sy];
  }
  return [(list[i] * (1 - w) + list[j] * w) * sx, (list[i + 1] * (1 - w) + list[j + 1] * w) * sy];
}

function drawCourt(g, d, frame, sx, sy, unit) {
  const { court, empty } = d;
  const per = court.lines * court.points;
  let [a, b, w] = [0, 0, 0];
  if (court.frames) {                                        // the camera moves: the court of this moment
    const f = court.frames;
    let lo = 0;
    let hi = f.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (f[m] <= frame) lo = m + 1; else hi = m; }
    a = lo - 1;
    if (a < 0) return;
    b = Math.min(f.length - 1, a + 1);
    if (f[b] - f[a] > court.maxGap || a === b) { if (frame - f[a] > court.maxGap / 2) return; b = a; } else w = (frame - f[a]) / (f[b] - f[a]);
  }
  const path = (line) => {
    let open = false;
    g.beginPath();
    for (let k = 0; k < court.points; k++) {
      const p = pointAt(court.data, per, a, b, w, line * court.points + k, empty, sx, sy);
      if (!p) return false;
      if (open) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
      open = true;
    }
    return open;
  };
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let line = 0; line < court.lines; line++) {
    const net = line >= court.floorLines;
    if (!path(line)) continue;
    g.globalAlpha = net ? (line === court.floorLines + 1 ? 0.45 : 0.95) : 0.9;
    g.strokeStyle = net ? '#ffffff' : COURT_FOUND;
    g.lineWidth = (net ? (line === court.floorLines ? 2.6 : 1.8) : 1.8) * unit;
    g.stroke();
  }
  g.globalAlpha = 1;
}

function drawPlayer(g, d, list, at, colour, name, sx, sy, unit) {
  const [a, b, w] = around(at, d.samples - 1);
  const p = Array.from({ length: d.joints }, (_, k) => pointAt(list, d.joints, a, b, w, k, d.empty, sx, sy));
  if (p.filter(Boolean).length < 4) return;
  const limbs = () => {
    g.beginPath();
    for (const [i, j] of BODY) if (p[i] && p[j]) { g.moveTo(...p[i]); g.lineTo(...p[j]); }
    g.stroke();
  };
  g.lineCap = 'round';
  g.globalAlpha = 0.55; g.strokeStyle = '#000'; g.lineWidth = 5.5 * unit; limbs();
  g.globalAlpha = 1; g.strokeStyle = colour; g.lineWidth = 2.8 * unit; limbs();
  const ys = p.filter(Boolean).map((q) => q[1]);
  const tall = Math.max(...ys) - Math.min(...ys);
  const head = p[0] || (p[1] && p[2] && [(p[1][0] + p[2][0]) / 2, Math.min(p[1][1], p[2][1]) - tall * 0.12]);
  if (!head) return;
  const r = Math.max(3 * unit, tall * 0.075);
  g.beginPath(); g.arc(head[0], head[1], r, 0, Math.PI * 2);
  g.globalAlpha = 0.55; g.strokeStyle = '#000'; g.lineWidth = 5.5 * unit; g.stroke();
  g.globalAlpha = 1; g.strokeStyle = colour; g.lineWidth = 2.8 * unit; g.stroke();
  // the name, above the head
  const size = 12.5 * unit;
  g.font = `700 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const wide = g.measureText(name).width + size * 1.1;
  const y = Math.max(size * 1.2, head[1] - r - size * 1.1);
  g.fillStyle = colour;
  g.beginPath(); g.roundRect(head[0] - wide / 2, y - size * 0.8, wide, size * 1.6, size * 0.8); g.fill();
  g.fillStyle = '#0b0d0f';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(name, head[0], y + size * 0.05);
}

function drawShuttle(g, d, at, sx, sy, unit, width) {
  const last = Math.min(d.samples - 1, Math.round(at));
  const p = [];
  for (let i = Math.max(0, last - TRAIL); i <= last; i++) p.push(d.shuttle[2 * i] === d.empty ? null : [d.shuttle[2 * i] * sx, d.shuttle[2 * i + 1] * sy]);
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  for (let i = 1; i < p.length; i++) {
    if (!p[i] || !p[i - 1] || Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 0.12 * width) continue;
    g.globalAlpha = 0.15 + 0.6 * (i / p.length);
    g.lineWidth = (0.8 + 2.2 * (i / p.length)) * unit;
    g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke();
  }
  g.globalAlpha = 1;
  const now = p.at(-1);
  if (!now) return;
  g.lineWidth = 2 * unit;
  g.beginPath(); g.arc(now[0], now[1], 7 * unit, 0, Math.PI * 2); g.stroke();
}

// { you: [[frame, "Smash 180 km/h"], ...], them: ... }
function titles(points) {
  const out = { you: [], them: [] };
  for (const s of points.flatMap((p) => p.strokes || [])) {
    const name = strokeName(s);
    if (!s.kind || s.sure === 'low' || !out[s.by]) continue;
    out[s.by].push([s.frame, `${name[0].toUpperCase()}${name.slice(1)}${s.kind === 'smash' && s.speedSure ? ` ${about(s.speed)} km/h` : ''}`]);
  }
  return out;
}

// What this player has just hit.
function justHit(list, frame, fps) {
  let [lo, hi] = [0, list.length];
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][0] <= frame) lo = m + 1; else hi = m; }
  const last = list[lo - 1];
  return last && frame - last[0] <= NAMED * fps ? last[1] : null;
}

export default function LiveDrawing({ video, url, near, far, points }) {
  const canvas = useRef(null);
  const hits = useMemo(() => titles(points), [points]);
  const [data, setData] = useState(null);

  useEffect(() => {
    let gone = false;
    load(url).then((d) => { if (!gone) setData(d); }).catch(() => {});
    return () => { gone = true; };
  }, [url]);

  useEffect(() => {
    const v = video.current;
    const c = canvas.current;
    if (!data || !v || !c) return undefined;
    const paint = (time) => {
      const box = c.getBoundingClientRect();
      if (!box.width || !v.videoWidth) return;
      const dpr = window.devicePixelRatio || 1;
      const [cw, ch] = [Math.round(box.width * dpr), Math.round(box.height * dpr)];
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      // the picture inside the player (there may be black bars around it)
      const fit = Math.min(cw / v.videoWidth, ch / v.videoHeight);
      const [w, h] = [v.videoWidth * fit, v.videoHeight * fit];
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cw, ch);
      g.setTransform(1, 0, 0, 1, (cw - w) / 2, (ch - h) / 2);
      g.beginPath(); g.rect(0, 0, w, h); g.save(); g.clip();
      const frame = Math.round(time * data.fps);
      const [sx, sy] = [w / data.scale, h / data.scale];
      const unit = Math.max(0.75, w / dpr / 900) * dpr;
      if (!data.hidden.some(([from, to]) => frame >= from && frame < to)) {
        const at = frame / data.step;
        drawCourt(g, data, frame, sx, sy, unit);
        for (const [who, list] of [[far, data.far], [near, data.near]]) {
          drawPlayer(g, data, list, at, who.colour, justHit(hits[who.key], frame, data.fps) || who.name, sx, sy, unit);
        }
        drawShuttle(g, data, at, sx, sy, unit, w);
      }
      g.restore();
    };
    // Frame-exact where the browser can tell which picture is on the screen.
    let handle = null;
    const exact = 'requestVideoFrameCallback' in v;
    const loop = (_, meta) => {
      paint(exact ? meta.mediaTime : v.currentTime);
      handle = exact ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop);
    };
    loop(0, { mediaTime: v.currentTime });
    const again = () => paint(v.currentTime);
    const sized = new ResizeObserver(again);
    sized.observe(c);
    v.addEventListener('seeked', again);
    v.addEventListener('loadeddata', again);
    return () => {
      if (exact) v.cancelVideoFrameCallback(handle); else cancelAnimationFrame(handle);
      sized.disconnect();
      v.removeEventListener('seeked', again);
      v.removeEventListener('loadeddata', again);
    };
  }, [data, video, hits, near.name, near.colour, near.key, far.name, far.colour, far.key]);

  return <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
