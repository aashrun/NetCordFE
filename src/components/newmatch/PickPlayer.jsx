import { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import CourtView from '../court/CourtView.jsx';
import { cn } from '../../lib/utils.js';

// A picture of the video with the two players to choose from.
export default function PickPlayer({ url, broken, onBroken, side, onPick, onDuration }) {
  const video = useRef(null);
  const [share, setShare] = useState(0.25);
  const show = (s) => {
    setShare(s);
    const v = video.current;
    if (v && Number.isFinite(v.duration)) v.currentTime = v.duration * s;
  };
  const half = (value, place, text) => (
    <button
      type="button" onClick={() => onPick(value, broken ? null : video.current?.currentTime)} aria-pressed={side === value}
      className={cn(
        'group absolute inset-x-0 flex justify-center p-3 outline-none sm:p-4 transition-colors focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring',
        place, side === value ? 'bg-brand/25 ring-4 ring-inset ring-brand' : 'hover:bg-white/10'
      )}
    >
      <span className={cn('rounded-full px-4 py-2 text-[15px] font-bold shadow-lg transition-colors sm:text-base', side === value ? 'bg-brand text-brand-foreground' : 'bg-black/75 text-white group-hover:bg-black')}>
        {text}
      </span>
    </button>
  );
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-black">
        {broken ? (
          <CourtView from={[3.05, 18.2, 3.6]} to={[3.05, 7.2, 0]} fov={58} w={640} h={360} className="block w-full" label="The court from behind" />
        ) : (
          <video
            ref={video} src={url} muted playsInline preload="auto" className="block max-h-[62vh] w-full object-contain"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (!v.videoWidth) { onBroken(); return; }     // sound only: the browser cannot show this kind of video
              onDuration(v.duration);
              v.currentTime = v.duration * share;
            }}
            onError={onBroken}
          />
        )}
        {half('far', 'top-0 h-[47%] items-start', 'The player further away')}
        {half('near', 'bottom-0 h-[53%] items-end', 'The player closer to the camera')}
      </div>
      {!broken && (
        <button type="button" onClick={() => show((share + 0.17) % 0.95)} className="mt-3 inline-flex items-center gap-2 text-[15px] font-medium text-muted-foreground hover:text-foreground">
          <RefreshCw className="h-4 w-4" /> Show another moment
        </button>
      )}
      {broken && <p className="mt-3 text-[15px] text-muted-foreground">Your browser cannot show this video, but NetCord can read it. So here is a drawing instead: choose where the player stands at the start of the video.</p>}
    </div>
  );
}
