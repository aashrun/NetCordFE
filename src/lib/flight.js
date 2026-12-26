// How a shuttle flies: gravity pulls it down, the air brakes it hard. The same law the video
// reader uses (NetCordML/rally/flight.py), to draw the way between two hits.
const G = 9.81;
const FALLS = 6.7; // m/s: the speed at which a shuttle falls when nothing else moves it
const DRAG = G / FALLS ** 2;
const STEP = 1 / 120; // s

// flight: [frames, x, y, z, vx, vy, vz] -> [[x, y, z], ...], `fps` places a second
export function path([frames, ...start], fps) {
  let [x, y, z, a, b, c] = start;
  const out = [[x, y, z]];
  const steps = Math.max(1, Math.round((frames / fps) / STEP));
  const every = Math.max(1, Math.round(1 / (30 * STEP)));
  for (let i = 1; i <= steps; i += 1) {
    const k = -DRAG * Math.hypot(a, b, c);
    a += k * a * STEP;
    b += k * b * STEP;
    c += (k * c - G) * STEP;
    x += a * STEP;
    y += b * STEP;
    z += c * STEP;
    if (i % every === 0 || i === steps) out.push([x, y, Math.max(0, z)]);
  }
  return out;
}
