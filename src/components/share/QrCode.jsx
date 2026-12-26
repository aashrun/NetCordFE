import { useMemo } from 'react';
import { encode } from 'uqr';

// A code for the camera of a phone. Always dark on white: that is what every phone can read.
export default function QrCode({ text, size = 168, className }) {
  const { data } = useMemo(() => encode(text, { ecc: 'M', border: 2 }), [text]);
  const d = data.flatMap((row, y) => row.map((on, x) => on && `M${x},${y}h1v1h-1z`)).filter(Boolean).join('');
  return (
    <svg viewBox={`0 0 ${data.length} ${data.length}`} width={size} height={size} shapeRendering="crispEdges" role="img" aria-label="Scan this with a phone" className={className}>
      <rect width="100%" height="100%" fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
