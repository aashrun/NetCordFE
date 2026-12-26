// What NetCord saw in every picture (live.json, NetCordML/services/live_view.py): the court lines, both bodies and the shuttle.
function numbers(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}

const kept = new Map();
export function loadLive(url) {
  if (!kept.has(url)) {
    kept.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error('no drawing'); return r.json(); })
      .then((d) => ({ ...d, near: numbers(d.near), far: numbers(d.far), shuttle: numbers(d.shuttle), court: { ...d.court, data: numbers(d.court.data) } }))
      .catch((e) => { kept.delete(url); throw e; }));
  }
  return kept.get(url);
}

// Where a player is in the pictures from one second to another: { x, y } the middle and { tall } the height, as shares of the
// picture, for every sample; null where they were not seen.
export function placesOf(live, side, from, to) {
  const list = live[side];
  const out = [];
  const [a, b] = [from, to].map((t) => Math.round((t * live.fps) / live.step));
  for (let i = Math.max(0, a); i <= Math.min(live.samples - 1, b); i += 1) {
    let [x0, x1, y0, y1, n] = [Infinity, -Infinity, Infinity, -Infinity, 0];
    for (let k = 0; k < live.joints; k += 1) {
      const at = (i * live.joints + k) * 2;
      if (list[at] === live.empty) continue;
      n += 1;
      x0 = Math.min(x0, list[at]); x1 = Math.max(x1, list[at]);
      y0 = Math.min(y0, list[at + 1]); y1 = Math.max(y1, list[at + 1]);
    }
    if (n >= 5) out.push({ t: (i * live.step) / live.fps, x: (x0 + x1) / 2 / live.scale, y: (y0 + y1) / 2 / live.scale, tall: (y1 - y0) / live.scale });
  }
  return out;
}
