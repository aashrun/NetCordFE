const LIME = '#c6f432';
const SIZE = 156;     // px
const ZOOM = 3.5;

// A magnifier in the corner of the picture where the finger is not. at: what it shows, as shares of the picture
export default function Lens({ src, rect, at }) {
  const right = at[0] < 0.5;
  return (
    <div
      className="pointer-events-none absolute overflow-hidden rounded-full border-2 border-white shadow-xl"
      style={{
        width: SIZE, height: SIZE, top: rect.top + 10, left: right ? rect.left + rect.w - SIZE - 10 : rect.left + 10,
        backgroundColor: '#222', backgroundRepeat: 'no-repeat', backgroundImage: `url("${src}")`,
        backgroundSize: `${rect.w * ZOOM}px ${rect.h * ZOOM}px`,
        backgroundPosition: `${SIZE / 2 - at[0] * rect.w * ZOOM}px ${SIZE / 2 - at[1] * rect.h * ZOOM}px`,
      }}
    >
      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2" style={{ background: LIME }} />
      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2" style={{ background: LIME }} />
    </div>
  );
}
