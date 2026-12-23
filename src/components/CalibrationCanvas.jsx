import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button.jsx';
import { saveCalibration } from '../lib/api.js';

const STEPS = [
  { key: 'FL', label: 'Far-left corner', color: '#c6f432' },
  { key: 'FR', label: 'Far-right corner', color: '#c6f432' },
  { key: 'NR', label: 'Near-right corner', color: '#ff6a48' },
  { key: 'NL', label: 'Near-left corner', color: '#ff6a48' },
];

// Badminton court model in meters. y=0 far baseline, y=13.4 near baseline,
// net at 6.7. Matches the pipeline's court_geometry model.
const CW = 6.1;
const CL = 13.4;
const NET = 6.7;
const MODEL_CORNERS = [[0, 0], [CW, 0], [CW, CL], [0, CL]]; // FL, FR, NR, NL
const MODEL_LINES = [
  [[0.46, 0], [0.46, CL]],
  [[CW - 0.46, 0], [CW - 0.46, CL]],
  [[0, NET - 1.98], [CW, NET - 1.98]],
  [[0, NET + 1.98], [CW, NET + 1.98]],
  [[0, 0.76], [CW, 0.76]],
  [[0, CL - 0.76], [CW, CL - 0.76]],
  [[CW / 2, 0], [CW / 2, NET - 1.98]],
  [[CW / 2, NET + 1.98], [CW / 2, CL]],
];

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

export default function CalibrationCanvas({
  matchId,
  onSaved,
  initialPoints,
  imageSrc,
  onConfirm,
  confirmLabel = 'Confirm corners',
}) {
  const imgRef = useRef(null);
  const [rect, setRect] = useState(null); // image bounding rect within padded wrap
  const [points, setPoints] = useState([]); // normalized-to-image [x, y], may be <0 or >1
  const [prefilled, setPrefilled] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!prefilled && points.length === 0 && initialPoints?.length === 4) {
      setPoints(initialPoints);
      setPrefilled(true);
    }
  }, [initialPoints, points.length, prefilled]);

  const measure = () => {
    const img = imgRef.current;
    if (img) {
      setRect({ w: img.clientWidth, h: img.clientHeight, left: img.offsetLeft, top: img.offsetTop });
    }
  };
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Pointer -> normalized image coords. Allowed to fall outside [0,1] so a
  // court corner cut off by the frame edge can be placed in the margin.
  const toNorm = (e) => {
    const img = imgRef.current.getBoundingClientRect();
    return [
      Math.max(-0.25, Math.min(1.25, (e.clientX - img.left) / img.width)),
      Math.max(-0.25, Math.min(1.25, (e.clientY - img.top) / img.height)),
    ];
  };

  const onClick = (e) => {
    if (dragIdx !== null) return;
    const pt = toNorm(e);
    setPoints((prev) => (prev.length >= 4 ? prev : [...prev, pt]));
  };
  const onPointerMove = (e) => {
    if (dragIdx === null) return;
    const next = points.slice();
    next[dragIdx] = toNorm(e);
    setPoints(next);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // Clamp to [0,1] for the pipeline (it works in image space); corners in
      // the margin still give the right homography direction.
      // Corners may sit OUTSIDE the frame (camera close to the court cuts the
      // near baseline off) — keep them where the user dragged them; the
      // backend fits the court to the painted lines that are visible.
      // Auto-detected corners of a partial view (portrait phone video, zoomed
      // pan) can lie far outside the frame; only guard against absurd values.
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

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {next ? (
            <>
              Click the{' '}
              <span className="font-medium" style={{ color: next.color }}>
                {next.label.toLowerCase()}
              </span>{' '}
              of the outer (doubles) court — {points.length}/4. A corner cut off by the frame edge? Drag it into the grey margin.
            </>
          ) : (
            'Drag any corner until the projected inner lines (service lines, centre line, net) sit on the real paint. Then confirm — NetCord fine-snaps from there.'
          )}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={!points.length} onClick={() => setPoints(points.slice(0, -1))}>
            Undo
          </Button>
          <Button variant="outline" size="sm" disabled={!points.length} onClick={() => setPoints([])}>
            Reset
          </Button>
          <Button size="sm" disabled={points.length !== 4 || saving} onClick={save}>
            {saving ? 'Saving…' : confirmLabel}
          </Button>
        </div>
      </div>

      {/* Padded wrap: image sits inset so off-frame corners have somewhere to live. */}
      <div
        className="relative cursor-crosshair select-none rounded-md border border-border bg-muted/40 p-[7%]"
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragIdx(null)}
        onPointerLeave={() => setDragIdx(null)}
      >
        <img
          ref={imgRef}
          src={imageSrc || `/api/matches/${matchId}/frame`}
          alt="Reference frame for court calibration"
          className="block w-full rounded-sm"
          draggable={false}
          onLoad={measure}
        />
        {rect && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {points.length >= 2 && (
              <polygon
                points={points.slice(0, points.length === 4 ? 4 : points.length).map((p) => toPx(p).join(',')).join(' ')}
                fill={points.length === 4 ? 'rgba(198,244,50,0.06)' : 'none'}
                stroke="#c6f432"
                strokeWidth="2"
                strokeDasharray={points.length === 4 ? 'none' : '5 4'}
              />
            )}
            {H && MODEL_LINES.map((seg, i) => {
              const a = toPx(projectPoint(H, seg[0][0], seg[0][1]));
              const b = toPx(projectPoint(H, seg[1][0], seg[1][1]));
              return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#7fd4ff" strokeWidth="1.2" opacity="0.85" />;
            })}
            {H && (() => {
              const a = toPx(projectPoint(H, 0, NET));
              const b = toPx(projectPoint(H, CW, NET));
              return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#ff6a48" strokeWidth="1.5" strokeDasharray="6 4" />;
            })()}
            {points.map((p, i) => {
              const [px, py] = toPx(p);
              return (
                <g key={i} className="pointer-events-auto" style={{ cursor: 'grab' }}>
                  <circle cx={px} cy={py} r="13" fill="transparent"
                    onPointerDown={(e) => { e.stopPropagation(); setDragIdx(i); }} />
                  <circle cx={px} cy={py} r="6" fill={STEPS[i].color} stroke="#080d0b" strokeWidth="1.5" />
                  <text x={px + 10} y={py - 10} fill={STEPS[i].color} fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">
                    {STEPS[i].key}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {H && (
        <p className="mt-2 text-xs text-muted-foreground">
          <span style={{ color: '#7fd4ff' }}>Blue</span> = projected court lines · <span style={{ color: '#ff6a48' }}>orange dashed</span> = net. Align them to the paint.
        </p>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
