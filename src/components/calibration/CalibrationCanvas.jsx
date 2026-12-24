import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import Corners from './Corners.jsx';
import Lens from './Lens.jsx';
import NextCorner from './NextCorner.jsx';
import { getFrame, saveCalibration } from '../../lib/api.js';

// The four outside corners, in the order the pipeline expects them.
const STEPS = [
  { key: 'FL', label: 'far left' },
  { key: 'FR', label: 'far right' },
  { key: 'NR', label: 'near right' },
  { key: 'NL', label: 'near left' },
];
const EDGE = 0.08;    // the grey border around the picture, as a share of its width
const EDGE_MAX = 0.45;

// How much grey border is needed on each side to see every corner, also the ones
// that the picture cuts off. `ratio` = height / width of the picture.
function borderFor(points, ratio) {
  const need = (outside) => Math.max(EDGE, Math.min(EDGE_MAX, outside > 0 ? outside + 0.05 : 0));
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    left: need(-Math.min(0, ...xs)),
    right: need(Math.max(1, ...xs) - 1),
    top: need(-Math.min(0, ...ys) * ratio),
    bottom: need((Math.max(1, ...ys) - 1) * ratio),
  };
}

const NO_PICTURE = 'The picture from this video could not be loaded. Reload the page, or read the video again (the three dots at the top).';

// Marks the four corners of the court in a picture of the video: tap them, pull them, or move them with the arrow keys.
//   initialPoints: corners that are known already; onConfirm(points): instead of saving them for the match
export default function CalibrationCanvas({
  matchId,
  onSaved,
  onCancel,
  initialPoints,
  imageSrc,
  onConfirm,
  confirmLabel = 'Use these corners',
}) {
  const imgRef = useRef(null);
  const [src, setSrc] = useState(imageSrc || null);
  const [ratio, setRatio] = useState(9 / 16);
  const [border, setBorder] = useState(() => borderFor([], 9 / 16));
  const [rect, setRect] = useState(null); // where the picture lies inside the frame around it
  const [points, setPoints] = useState([]); // shares of the picture; below 0 or above 1 is outside it
  const [prefilled, setPrefilled] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [lastIdx, setLastIdx] = useState(null);
  const [pointer, setPointer] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // The picture needs the signed-in user, so it cannot simply be an address.
  useEffect(() => {
    if (imageSrc) { setSrc(imageSrc); return undefined; }
    let url;
    getFrame(matchId).then((u) => { url = u; setSrc(u); }).catch(() => setError(NO_PICTURE));
    return () => url && URL.revokeObjectURL(url);
  }, [imageSrc, matchId]);

  useEffect(() => {
    if (!prefilled && points.length === 0 && initialPoints?.length === 4) {
      setPoints(initialPoints);
      setPrefilled(true);
    }
  }, [initialPoints, points.length, prefilled]);

  // The border follows the corners, but not while one is being dragged: the
  // picture would move under the finger.
  useEffect(() => {
    if (dragIdx === null) setBorder(borderFor(points, ratio));
  }, [points, ratio, dragIdx]);

  const measure = () => {
    const img = imgRef.current;
    if (img?.clientWidth) setRect({ w: img.clientWidth, h: img.clientHeight, left: img.offsetLeft, top: img.offsetTop });
  };
  useLayoutEffect(measure, [border, ratio, src]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // A corner that is cut off by the picture can be put next to it, on the border.
  const toNorm = (e) => {
    const img = imgRef.current.getBoundingClientRect();
    const inside = (v, low, high) => Math.max(low, Math.min(high, v));
    return [
      inside((e.clientX - img.left) / img.width, -border.left, 1 + border.right),
      inside((e.clientY - img.top) / img.height, -border.top / ratio, 1 + border.bottom / ratio),
    ];
  };

  const onClick = (e) => {
    if (dragIdx !== null || points.length >= 4) return;
    setPoints([...points, toNorm(e)]);
    setLastIdx(points.length);
  };
  const onPointerMove = (e) => {
    if (!imgRef.current) return;
    const at = toNorm(e);
    if (e.pointerType === 'mouse' || dragIdx !== null) setPointer(at);
    if (dragIdx === null) return;
    const next = points.slice();
    next[dragIdx] = at;
    setPoints(next);
  };
  const letGo = () => { setDragIdx(null); setPointer(null); };

  // The arrow keys move the last corner by one pixel.
  const onKeyDown = (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || lastIdx === null || !points[lastIdx] || !imgRef.current) return;
    e.preventDefault();
    const { naturalWidth: w, naturalHeight: h } = imgRef.current;
    const next = points.slice();
    next[lastIdx] = [points[lastIdx][0] + step[0] / w, points[lastIdx][1] + step[1] / h];
    setPoints(next);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // Corners found by the app can lie far outside the picture (a zoomed-in
      // view); only absurd values are cut.
      const clamped = points.map(([x, y]) => [Math.max(-3, Math.min(4, x)), Math.max(-3, Math.min(4, y))]);
      if (onConfirm) await onConfirm(clamped);
      else await saveCalibration(matchId, clamped);
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const next = STEPS[points.length];
  const showLens = rect && src && pointer && (dragIdx !== null || points.length < 4);
  const share = (side) => `${(border[side] / (1 + border.left + border.right)) * 100}%`;
  const farOut = points.some(([x, y]) => x < -border.left || x > 1 + border.right || y * ratio < -border.top || (y - 1) * ratio > border.bottom);

  return (
    <div>
      <div className={`mb-4 flex items-center gap-5 ${src ? '' : 'invisible'}`}>
        {next && <NextCorner index={points.length} />}
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-xl font-bold text-foreground">
            {next ? <>Now tap the <span className="text-brand-ink">{next.label}</span> corner</> : 'Do the thin lines lie on the painted ones?'}
          </p>
          <p className="mt-1 text-[15px] leading-6 text-muted-foreground">
            {next
              ? `Corner ${points.length + 1} of 4, on the outermost lines. Is it outside the picture? Then tap on the grey border where it would be.`
              : farOut
                ? 'If not, pull a corner to its place. A corner far outside the picture is not shown here: leave it, or start over.'
                : 'If not, pull a corner to its place. It does not have to be perfect: we fit the lines exactly afterwards.'}
          </p>
        </div>
      </div>

      <div
        className="relative cursor-crosshair touch-none select-none overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ paddingLeft: share('left'), paddingRight: share('right'), paddingTop: share('top'), paddingBottom: share('bottom') }}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerLeave={letGo}
      >
        {src ? (
          <img
            ref={imgRef} src={src} alt="A picture from your video" className="block w-full rounded-sm" draggable={false}
            onLoad={(e) => { setRatio(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth); measure(); }}
            onError={() => { setSrc(null); setError(NO_PICTURE); }}
          />
        ) : (
          <div className="flex aspect-video items-center justify-center text-[15px] text-muted-foreground">{error ? 'No picture' : 'Loading the picture …'}</div>
        )}
        {rect && <Corners points={points} rect={rect} onGrab={(i) => { setDragIdx(i); setLastIdx(i); setPointer(points[i]); }} />}
        {showLens && <Lens src={src} rect={rect} at={pointer} />}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button size="xl" disabled={!src || points.length !== 4 || saving} onClick={save}>{saving ? 'Saving …' : confirmLabel}</Button>
        <Button variant="ghost" className="h-11 rounded-full px-4" disabled={!points.length} onClick={() => setPoints(points.slice(0, -1))}>
          <Undo2 /> Undo
        </Button>
        <Button variant="ghost" className="h-11 rounded-full px-4" disabled={!points.length} onClick={() => setPoints([])}>Start over</Button>
        {onCancel && <Button variant="ghost" className="ml-auto h-11 rounded-full px-4" onClick={onCancel}>Cancel</Button>}
      </div>
      {error && <p className="mt-3 text-[15px] text-danger" role="alert">{error}</p>}
    </div>
  );
}
