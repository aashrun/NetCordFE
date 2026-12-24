import { useCallback, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import Notice from '../Notice.jsx';
import CoachDetails from '../coach/CoachDetails.jsx';
import Level from '../insight/Level.jsx';
import Mistakes from '../insight/Mistakes.jsx';
import Style from '../insight/Style.jsx';
import Tempo from '../insight/Tempo.jsx';
import ScoreBoard from '../match/ScoreBoard.jsx';
import PointByPoint from '../point/PointByPoint.jsx';
import CoachNote from './CoachNote.jsx';
import FavouriteShots from './FavouriteShots.jsx';
import HowSure from './HowSure.jsx';
import Notes from './Notes.jsx';
import RallyTable from './RallyTable.jsx';
import ReportHead from './ReportHead.jsx';
import { useBook } from '../../lib/useBook.js';
import { namesOf } from '../../lib/words.js';

// The whole report of a match. onRead: read the video again; onChange: parts of the match changed.
export default function Report({ match, onRead, onChange }) {
  const { report } = match;
  const names = namesOf(match);
  const book = useBook(match, names);
  const watch = useRef(null);
  const [active, setActive] = useState(null);            // the point the video is showing
  const show = useCallback((point) => watch.current?.play(point), []);
  const video = <PointByPoint ref={watch} match={match} book={book} report={report} names={names} onActive={setActive} onFixed={onChange} />;

  if (report.outdated) {
    return (
      <>
        <Notice title="This report is from an older version" text="The old version measured distances too long and missed rallies. Read the video again to get the new report.">
          <Button onClick={() => onRead()}><RefreshCw /> Read it again</Button>
        </Notice>
        {video}
      </>
    );
  }
  return (
    <>
      {!match.artifacts?.book && report.rallies.length > 0 && (
        <Notice title="NetCord can do more now" text="The score, every stroke of every rally, and who made which mistake. The video does not have to be read again for that, it takes a few minutes.">
          <Button onClick={() => onRead({ analyzeOnly: true })}><RefreshCw /> Work it out</Button>
        </Notice>
      )}
      <ReportHead match={match} report={report} names={names} />
      <ScoreBoard match={match} book={book} names={names} active={active} onPick={show} onFixed={onChange} />
      {video}
      <CoachNote match={match} />
      <Notes report={report} names={names} />
      <Mistakes book={book} names={names} onPick={show} />
      <Tempo book={book} names={names} active={active} onPick={show} />
      <Style book={book} names={names} onPick={show} />
      <Level book={book} names={names} />
      <FavouriteShots report={report} names={names} />
      <RallyTable report={report} book={book} names={names} />
      <HowSure match={match} report={report} book={book} names={names} />
      <CoachDetails match={match} report={report} names={names} />
    </>
  );
}
