import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Button } from './ui/button.jsx';
import { COURT_L as CL, COURT_W as CW, CourtLines, LINES, NET_Y as NET, NetLine } from './court/CourtLines.jsx';
import { getFrame, saveCalibration } from '../lib/api.js';

// The four outside corners, in the order the pipeline expects them.
const STEPS = [
  { key: 'FL', label: 'far left' },
  { key: 'FR', label: 'far right' },
  { key: 'NR', label: 'near right' },
  { key: 'NL', label: 'near left' },
];
const MODEL_CORNERS = [[0, 0], [CW, 0], [CW, CL], [0, CL]];
const LIME = '#c6f432';
const SKY = '#7fd4ff';
const LENS = 156;     // px, the magnifier
const ZOOM = 3.5;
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

// Homography from 4 model corners -> 4 image points (normalized), via DLT.
function solveHomography(dst) {
  const src = MODEL_CORNERS;
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [X, Y] = src[i];
    const [x, y] = dst[i];
    A.push([X, Y, 1, 0, 0, 0, -x * X, -x * Y]);
    b.push(x);
    A.push([0, 0, 0, X, Y, 1, -y * X, -y * Y]);
    b.push(y);
  }
  // Solve 8x8 A h = b by Gaussian elimination.
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-9) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const H = [];
  for (let i = 0; i < n; i++) H.push(M[i][n] / M[i][i]);
  return [H[0], H[1], H[2], H[3], H[4], H[5], H[6], H[7], 1];
}

function projectPoint(H, X, Y) {
  const w = H[6] * X + H[7] * Y + H[8];
  return [(H[0] * X + H[1] * Y + H[2]) / w, (H[3] * X + H[4] * Y + H[5]) / w];
}

// Which corner comes next, on a small court.
function NextCorner({ index }) {
  return (
    <svg viewBox="-1.2 -1 8.5 15.4" className="h-24 w-auto shrink-0" aria-hidden="true">
      <CourtLines opacity={0.6} width={0.09} />
      <NetLine width={0.1} />
      {MODEL_CORNERS.map(([x, y], i) => (
        <circle
          key={i} cx={x} cy={y} r={i === index ? 0.85 : 0.5}
          className={i === index ? 'animate-pulse' : undefined}
          fill={i <= index ? 'hsl(var(--brand-ink))' : 'hsl(var(--background))'}
          stroke="hsl(var(--brand-ink))" strokeWidth="0.16"
        />
      ))}
    </svg>
  );
}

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
  const toPx = ([x, y]) => rect && [rect.left + x * rect.w, rect.top + y * rect.h];
  const H = points.length === 4 ? solveHomography(points) : null;
  const showLens = rect && src && pointer && (dragIdx !== null || points.length < 4);
  const lensRight = pointer && pointer[0] < 0.5;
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
        {rect && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {points.length >= 2 && (
              <polygon
                points={points.map((p) => toPx(p).join(',')).join(' ')}
                fill={points.length === 4 ? `${LIME}14` : 'none'} stroke={LIME} strokeWidth="2"
                strokeDasharray={points.length === 4 ? 'none' : '5 4'}
              />
            )}
            {H && LINES.slice(4).map(([x1, y1, x2, y2], i) => {
              const a = toPx(projectPoint(H, x1, y1));
              const b = toPx(projectPoint(H, x2, y2));
              return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={SKY} strokeWidth="1.3" />;
            })}
            {H && (() => {
              const a = toPx(projectPoint(H, 0, NET));
              const b = toPx(projectPoint(H, CW, NET));
              return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeWidth="1.5" strokeDasharray="6 4" />;
            })()}
            {points.map((p, i) => {
              const [px, py] = toPx(p);
              return (
                <g key={i} className="pointer-events-auto" style={{ cursor: 'grab' }}>
                  <circle
                    cx={px} cy={py} r="22" fill="transparent"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => { e.stopPropagation(); setDragIdx(i); setLastIdx(i); setPointer(p); }}
                  />
                  <circle cx={px} cy={py} r="8" fill="none" stroke="#000" strokeWidth="5" pointerEvents="none" />
                  <circle cx={px} cy={py} r="8" fill="none" stroke={LIME} strokeWidth="2.5" pointerEvents="none" />
                  <circle cx={px} cy={py} r="1.6" fill={LIME} pointerEvents="none" />
                </g>
              );
            })}
          </svg>
        )}
        {showLens && (
          <div
            className="pointer-events-none absolute overflow-hidden rounded-full border-2 border-white shadow-xl"
            style={{
              width: LENS, height: LENS, top: rect.top + 10, left: lensRight ? rect.left + rect.w - LENS - 10 : rect.left + 10,
              backgroundColor: '#222', backgroundRepeat: 'no-repeat', backgroundImage: `url("${src}")`,
              backgroundSize: `${rect.w * ZOOM}px ${rect.h * ZOOM}px`,
              backgroundPosition: `${LENS / 2 - pointer[0] * rect.w * ZOOM}px ${LENS / 2 - pointer[1] * rect.h * ZOOM}px`,
            }}
          >
            <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2" style={{ background: LIME }} />
            <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2" style={{ background: LIME }} />
          </div>
        )}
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
