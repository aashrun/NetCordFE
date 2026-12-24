import { useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Section from '../report/Section.jsx';
import PointList from './PointList.jsx';
import PointSheet from './PointSheet.jsx';
import Timeline from './Timeline.jsx';
import VideoPlayer, { LEAD } from './VideoPlayer.jsx';

// The video with all its points. `ref` lets every other part of the report show a point here:
// play(point).
export default function PointByPoint({ ref, match, book, report, names, onActive, onFixed }) {
  const video = useRef(null);
  const player = useRef(null);
  const [now, setNow] = useState(0);
  const [picked, setPicked] = useState(null);

  // The points of the book, or, for a match that has none, just the rallies.
  const rallies = useMemo(() => (book
    ? book.points.map((p) => ({ id: p.id, number: p.number, before: p.before, startSec: p.startSec, endSec: p.endSec, shots: p.strokes.length, strokes: p.strokes, winner: p.winner }))
    : report?.rallies || []), [book, report]);
  const duration = Math.max(match.meta?.duration_sec || 0, rallies.at(-1)?.endSec || 0, 1);

  const onTime = useCallback((t) => {
    setNow(t);
    // the point follows the video; between two points the last one stays
    const r = rallies.find((x) => t >= x.startSec - LEAD - 0.05 && t <= x.endSec + 0.4);
    if (r) { setPicked(r.id); onActive?.(r.id); }
  }, [rallies, onActive]);

  const play = useCallback((p) => {
    setPicked(p.id);
    onActive?.(p.id);
    player.current?.seek(p.startSec - LEAD);
    player.current?.into();
  }, [onActive]);
  useImperativeHandle(ref, () => ({ play }), [play]);

  const point = book?.byId[picked] || book?.points[0];
  let sub = 'We found no rallies in this video.';
  if (book?.points.length) sub = 'Tap a point to watch it. Every bar under the video is one rally: the wider the longer, the taller the more strokes.';
  else if (rallies.length) sub = 'Every bar under the video is one rally: the wider the longer, the taller the more strokes.';

  return (
    <Section title={rallies.length ? 'Point by point' : 'The video'} sub={sub} className="print:hidden">
      <div className={book?.points.length ? 'grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_370px]' : undefined}>
        <VideoPlayer ref={player} video={video} match={match} rallies={rallies} names={names} onTime={onTime}>
          {rallies.length > 0 && <div className="mt-3"><Timeline rallies={rallies} duration={duration} now={now} active={picked} onPick={play} names={names} /></div>}
        </VideoPlayer>
        {book?.points.length > 0 && (
          <div className="relative lg:min-h-[420px]">
            <PointList book={book} names={names} active={point?.id} onPick={play} className="lg:absolute lg:inset-0" />
          </div>
        )}
      </div>
      {point && (
        <PointSheet
          match={match} book={book} point={point} names={names} video={video}
          onPick={play} onPlay={play} onSeek={(t) => player.current?.seek(t)} onFixed={onFixed}
        />
      )}
    </Section>
  );
}
