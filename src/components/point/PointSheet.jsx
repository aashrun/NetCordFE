import { useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import CheckStrokes from './CheckStrokes.jsx';
import FixPoint from './FixPoint.jsx';
import RallyDrawing from './RallyDrawing.jsx';
import ToAndFro from './ToAndFro.jsx';
import { useAccess } from '../../lib/access.jsx';
import { howItEnded } from '../../lib/book.js';
import { useVideoTime } from '../../lib/useVideoTime.js';
import { inSentence, plural } from '../../lib/words.js';

const BEFORE = 0.5;          // s of the video shown before a stroke somebody taps

function Step({ to, onPick, label, children }) {
  return (
    <button
      type="button" aria-label={label} disabled={!to} onClick={() => onPick(to)}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-foreground/60 disabled:opacity-35 disabled:hover:border-border"
    >
      {children}
    </button>
  );
}

// "What happened at 14-16?": how it ended, the rally in the air, and every stroke to and fro.
export default function PointSheet({ match, book, point, names, video, onPick, onPlay, onSeek, onFixed }) {
  const { owner } = useAccess();
  const [hover, setHover] = useState(null);
  const [fixing, setFixing] = useState(null);             // the stroke somebody puts right
  const { strokes } = point;
  const active = useVideoTime(video, (t) => (t < (strokes[0]?.t ?? Infinity) - 0.05 || t > point.endSec + 0.8 ? null : strokes.findLast((s) => s.t <= t + 0.03)?.n ?? null));
  const at = book.points.indexOf(point);
  const { ending } = point;
  const winner = point.winner && (point.winner === 'you' ? `${names.you} won` : `${names.them} won`);
  const line = [
    winner, plural(strokes.length, 'stroke'), `${Math.max(1, Math.round(point.sec))} s`,
    point.server && `${point.server === 'you' ? names.you : names.them} served`,
    point.metres.you != null && `${inSentence('you', names)} ran ${Math.round(point.metres.you)} m, ${inSentence('them', names)} ${Math.round(point.metres.them)} m`,
  ].filter(Boolean).join(' · ');

  return (
    <div className="mt-8 border-t border-border pt-7">
      <div className="flex items-center justify-between gap-6">
        <p className="numbers text-[34px] leading-none text-foreground sm:text-[40px]">
          <span className="mr-2 align-middle font-sans text-base font-medium tracking-normal text-muted-foreground">At</span>
          <span className="text-you">{point.before[0]}</span><span className="text-muted-foreground/60">–</span><span className="text-them">{point.before[1]}</span>
          {point.scoreSure < 0.8 && <span className="ml-1 text-xl text-warning" title="Not sure about this score">?</span>}
        </p>
        <div className="flex shrink-0 gap-2">
          <Step to={book.points[at - 1]} onPick={onPick} label="The point before"><ChevronLeft className="h-5 w-5" /></Step>
          <Step to={book.points[at + 1]} onPick={onPick} label="The next point"><ChevronRight className="h-5 w-5" /></Step>
        </div>
      </div>
      <p className="mt-3 max-w-3xl text-xl font-bold leading-7 text-foreground">{howItEnded(point)}</p>
      <p className="mt-1 text-[15px] leading-6 text-muted-foreground">{line}{point.point && ending.sure === 'low' && '. We are not sure how it ended.'}</p>
      {strokes.length > 0 ? (
        <div className="mt-6 grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <RallyDrawing key={point.id} match={match} point={point} video={video} fps={match.meta?.fps || 30} show={hover} />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => onPlay(point)}><Play className="fill-current" /> Play it</Button>
              <p className="text-[13px] leading-5 text-muted-foreground">It runs along with the video. Drag it to look from another side.</p>
            </div>
          </div>
          <div className="relative lg:min-h-[320px]">
            <div className="grid max-lg:max-h-[480px] lg:absolute lg:inset-0"><ToAndFro point={point} names={names} active={hover ?? active} onPick={(s) => onSeek(s.t - BEFORE)} onHover={setHover} onFix={owner && match.canKeepScore ? (s) => { video.current?.pause(); setFixing(s.n); } : null} /></div>
          </div>
        </div>
      ) : (
        <p className="mt-6 text-[15px] text-muted-foreground">We could not follow the shuttle in this rally.</p>
      )}
      {fixing != null && <CheckStrokes match={match} book={book} names={names} events={[{ rally: point.id, n: fixing }]} onFixed={onFixed} onClose={() => setFixing(null)} />}
      {owner && <div className="mt-6"><FixPoint key={point.id} match={match} point={point} names={names} onFixed={onFixed} /></div>}
    </div>
  );
}
