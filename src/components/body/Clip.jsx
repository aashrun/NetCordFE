import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { loadLive, placesOf } from '../../lib/live.js';
import { cn } from '../../lib/utils.js';

const FILL = 0.62;            // of the height of the picture is the player
const MOST = 5.5;             // times larger than the video, no more: it only gets blurred

const middle = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

// A piece of the video with the picture going along with one player, large enough to see what they do.
export default function Clip({ ref, src, live, side, zero, from, to, t, className, children }) {
  const box = useRef(null);
  const [shape, setShape] = useState(1);                                                   // of the box: width / height
  useLayoutEffect(() => {
    const look = () => { const { clientWidth: w, clientHeight: h } = box.current; if (w && h) setShape(w / h); };
    look();
    const eye = new ResizeObserver(look);
    eye.observe(box.current);
    return () => eye.disconnect();
  }, []);
  const [places, setPlaces] = useState(null);
  const [wide, setWide] = useState(16 / 9);
  useEffect(() => {
    let gone = false;
    setPlaces(null);
    if (live) loadLive(live).then((d) => { if (!gone) setPlaces(placesOf(d, side, zero + from - 0.4, zero + to + 0.4)); }).catch(() => {});
    return () => { gone = true; };
  }, [live, side, zero, from, to]);

  const zoom = useMemo(() => (places?.length ? Math.min(MOST, Math.max(1, FILL / middle(places.map((p) => p.tall)))) : 1), [places]);
  // the picture follows calmly: the mean of the places around this moment
  const at = useMemo(() => {
    if (!places?.length) return { x: 0.5, y: 0.5 };
    let [x, y, w] = [0, 0, 0];
    for (const p of places) { const k = Math.exp(-0.5 * ((p.t - zero - t) / 0.22) ** 2) + 1e-9; x += k * p.x; y += k * p.y; w += k; }
    return { x: x / w, y: y / w };
  }, [places, t, zero]);

  // the video in units of the box: as high as the box when zoom is 1
  const [h, w] = [zoom, (zoom * wide) / shape];
  const left = Math.min(0, Math.max(1 - w, 0.5 - at.x * w));
  const top = Math.min(0, Math.max(1 - h, 0.5 - at.y * h));
  return (
    <div ref={box} className={cn('relative overflow-hidden rounded-xl bg-black', className)}>
      <video
        ref={ref} src={src} muted playsInline preload="auto" tabIndex={-1} className="absolute max-w-none"
        onLoadedMetadata={(e) => { setWide(e.currentTarget.videoWidth / e.currentTarget.videoHeight || 16 / 9); e.currentTarget.currentTime = Math.max(0, zero + from); }}
        style={{ width: `${100 * w}%`, height: `${100 * h}%`, left: `${100 * left}%`, top: `${100 * top}%` }}
      />
      {children}
    </div>
  );
}
