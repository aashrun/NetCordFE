import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { Switch } from '../ui/switch.jsx';
import { cn } from '../../lib/utils.js';
import LiveDrawing, { COURT_FOUND } from './LiveDrawing.jsx';

export const LEAD = 0.8;                                  // s shown before a rally starts and after it ends
const ON_VIDEO = { you: '#c6f432', them: '#4f9dff' };     // the same in light and dark: a video is neither

function Option({ on, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 font-medium text-foreground">
      <Switch checked={on} onCheckedChange={onChange} aria-label={children} />
      {children}
    </label>
  );
}

// The video of the match with everything NetCord sees drawn on it. `ref` gives the page a hand on
// it: seek(seconds).
export default function VideoPlayer({ ref, video, match, rallies, names, onTime, children }) {
  const box = useRef(null);
  const [plain, setPlain] = useState(false);
  const [full, setFull] = useState(false);
  const [onlyRallies, setOnlyRallies] = useState(false);
  const resume = useRef(null);

  const a = match.artifacts || {};
  // Matches from before live.json have the drawing burned into a second video.
  const src = a.live || plain ? a.sourceVideo || a.overlayVideo : a.overlayVideo || a.sourceVideo;
  const canDraw = a.live ? a.sourceVideo : a.overlayVideo && a.sourceVideo;
  const mine = match.playerSide === 'far' ? 'far' : 'near';
  const look = (side) => { const who = side === mine ? 'you' : 'them'; return { key: who, colour: ON_VIDEO[who], name: names[who] }; };

  useImperativeHandle(ref, () => ({
    seek(sec, play = true) {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, sec);
      onTime(v.currentTime);
      if (play) v.play().catch(() => {});
    },
    into: () => box.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
  }), [video, onTime]);

  // Changing between two versions of the video keeps the place.
  const showDrawing = (on) => {
    const v = video.current;
    resume.current = v && !a.live ? { at: v.currentTime, playing: !v.paused } : null;
    setPlain(!on);
  };
  const goOn = () => {
    const r = resume.current;
    if (!r) return;
    resume.current = null;
    video.current.currentTime = r.at;
    if (r.playing) video.current.play().catch(() => {});
  };

  // The whole box goes full screen, with the drawing; the browser's own button would take the bare
  // video. (iPhones only offer that.)
  const canFill = Boolean(document.fullscreenEnabled);
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const tick = () => {
    const v = video.current;
    if (!v) return;
    const t = v.currentTime;
    onTime(t);
    if (!onlyRallies || !rallies.length || v.paused || v.seeking) return;
    if (rallies.some((r) => t >= r.startSec - LEAD - 0.1 && t <= r.endSec + LEAD)) return;
    const next = rallies.find((r) => r.startSec - LEAD > t);
    if (next) v.currentTime = Math.max(0, next.startSec - LEAD);
    else v.pause();
  };

  if (!src) return null;
  return (
    <div className="min-w-0">
      <div ref={box} className={cn('group/video relative scroll-mt-4 overflow-hidden bg-black', full ? 'flex h-full w-full items-center' : 'rounded-xl')}>
        <video
          ref={video} src={src} controls controlsList={canFill ? 'nofullscreen' : undefined} playsInline preload="metadata"
          poster={a.live ? undefined : a.thumb || undefined}
          className={cn('block w-full object-contain', full ? 'h-full' : 'max-h-[72vh]')}
          onTimeUpdate={tick} onLoadedMetadata={goOn}
        />
        {a.live && !plain && <LiveDrawing video={video} url={a.live} near={look('near')} far={look('far')} points={rallies} />}
        {canFill && (
          <button
            type="button" aria-label={full ? 'Leave full screen' : 'Full screen'}
            onClick={() => (full ? document.exitFullscreen() : box.current.requestFullscreen())}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white transition-opacity hover:bg-black/80 focus-visible:opacity-100 group-hover/video:opacity-100 lg:opacity-0"
          >
            {full ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </button>
        )}
      </div>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
        {rallies.length > 0 && <Option on={onlyRallies} onChange={setOnlyRallies}>Play only the rallies</Option>}
        {canDraw && <Option on={!plain} onChange={showDrawing}>Show what NetCord sees</Option>}
        {a.live && !plain && (
          <span className="flex items-center gap-4 text-[13px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: COURT_FOUND }} /> the court we found</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-foreground" /> the shuttle</span>
          </span>
        )}
      </div>
    </div>
  );
}
