import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { COURT_L, COURT_W, CourtLines, NetLine } from './court/CourtLines.jsx';
import { cn } from '../lib/utils.js';

const isVideo = (f) => f && (f.type.startsWith('video/') || /\.(mp4|mov|m4v|mkv|avi|webm|mts)$/i.test(f.name));

// Drop the video on the court, or tap it to choose one.
export default function VideoDrop({ onFile, title = 'Choose your video', sub = 'or drop it here', upright = false, className }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState(null);
  const take = (file) => {
    if (!file) return;
    if (!isVideo(file)) { setError('That is not a video. Please choose a video file, like MP4 or MOV.'); return; }
    setError(null);
    onFile(file);
  };
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}
        className={cn(
          'group relative block w-full overflow-hidden rounded-2xl bg-court text-foreground outline-none',
          upright && 'h-full',
          'transition-shadow focus-visible:ring-2 focus-visible:ring-ring',
          over ? 'ring-4 ring-brand' : 'hover:ring-2 hover:ring-brand-ink'
        )}
      >
        {upright ? (
          <svg viewBox={`-0.7 -0.7 ${COURT_W + 1.4} ${COURT_L + 1.4}`} className="mx-auto block h-full max-h-full w-full" aria-hidden="true">
            <CourtLines floor={false} opacity={0.4} width={0.045} />
            <NetLine width={0.07} />
          </svg>
        ) : (
          <svg viewBox={`-0.55 -0.55 ${COURT_L + 1.1} ${COURT_W + 1.1}`} className="block w-full" aria-hidden="true">
            <g transform={`translate(0 ${COURT_W}) rotate(-90)`}>
              <CourtLines floor={false} opacity={0.55} width={0.045} />
              <NetLine width={0.06} />
            </g>
          </svg>
        )}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <span className={cn('flex h-16 w-16 items-center justify-center rounded-full bg-brand text-brand-foreground transition-transform duration-200', over ? 'scale-125' : 'group-hover:scale-110')}>
            <Plus className="h-8 w-8" strokeWidth={2.4} />
          </span>
          <span className="bg-court px-3 py-0.5">
            <span className="display-title block text-xl sm:text-2xl">{over ? 'Let go' : title}</span>
            <span className="mt-1 hidden text-[15px] leading-5 text-muted-foreground sm:block">{sub}</span>
          </span>
        </span>
      </button>
      <input ref={input} type="file" accept="video/*,.mkv,.mts" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
      {error && <p className="mt-3 text-[15px] text-danger" role="alert">{error}</p>}
    </div>
  );
}
