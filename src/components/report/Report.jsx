import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, Clapperboard, PersonStanding, RefreshCw, Star, Swords } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import Notice from '../Notice.jsx';
import SeeStroke from '../body/SeeStroke.jsx';
import CoachDetails from '../coach/CoachDetails.jsx';
import Level from '../insight/Level.jsx';
import Mistakes from '../insight/Mistakes.jsx';
import Style from '../insight/Style.jsx';
import Tempo from '../insight/Tempo.jsx';
import ScoreBoard from '../match/ScoreBoard.jsx';
import PointByPoint from '../point/PointByPoint.jsx';
import BodyTab from '../skills/BodyTab.jsx';
import NextSteps from '../skills/NextSteps.jsx';
import SixSkills from '../skills/SixSkills.jsx';
import Strong from '../skills/Strong.jsx';
import CoachNote from './CoachNote.jsx';
import FavouriteShots from './FavouriteShots.jsx';
import HowSure from './HowSure.jsx';
import Movement from './Movement.jsx';
import Notes from './Notes.jsx';
import RallyTable from './RallyTable.jsx';
import SummaryHead from './SummaryHead.jsx';
import Tabs from './Tabs.jsx';
import TrainingSheet from './TrainingSheet.jsx';
import { useAccess } from '../../lib/access.jsx';
import { useBook } from '../../lib/useBook.js';
import { useSkills } from '../../lib/useSkills.js';
import { rowOf } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';
import { namesOf } from '../../lib/words.js';

const TABS = [
  { key: 'summary', title: 'Summary', icon: Star },
  { key: 'rallies', title: 'Rallies', icon: Clapperboard },
  { key: 'body', title: 'Body', icon: PersonStanding },
  { key: 'game', title: 'Game', icon: Swords },
  { key: 'coach', title: 'For the coach', short: 'Coach', icon: ClipboardList },
];

// The whole report of a match, in five parts. onRead: read the video again; onChange: parts of the match changed; onCheck: look at
// the strokes that are not sure; paper: it is being printed, 'player' (the summary) or 'coach' (all parts).
export default function Report({ match, paper = null, onRead, onChange, onCheck = null }) {
  const { report } = match;
  const { owner, sees } = useAccess();
  const names = namesOf(match);
  const book = useBook(match, names);
  const skills = useSkills(match);
  const watch = useRef(null);
  const [params, setParams] = useSearchParams();
  const [active, setActive] = useState(null);            // the point the video is showing
  const [seeing, setSeeing] = useState(null);            // the strokes that are open in 3D
  const wanted = useRef(null);                           // something to go to once its part is on the screen
  const tabs = TABS.filter((t) => t.key === 'summary' || (sees(t.key) && (t.key !== 'body' || skills)));
  const part = tabs.some((t) => t.key === params.get('part')) ? params.get('part') : 'summary';
  const [opened, setOpened] = useState(() => new Set([part]));
  useEffect(() => { setOpened((o) => (o.has(part) ? o : new Set([...o, part]))); }, [part]);

  const go = useCallback((key, then) => {
    wanted.current = then || null;
    setParams((p) => { if (key === 'summary') p.delete('part'); else p.set('part', key); return p; }, { replace: true, preventScrollReset: true });
    if (!then) document.querySelector('[data-scroll]')?.scrollTo({ top: 0 });
  }, [setParams]);
  useEffect(() => { const f = wanted.current; wanted.current = null; if (f) requestAnimationFrame(f); }, [part, opened]);
  const show = useCallback((point) => {
    if (part === 'rallies') watch.current?.play(point); else go('rallies', () => watch.current?.play(point));
  }, [part, go]);
  // A link can ask for the strokes behind one thing: /matches/<id>?see=over_ready
  const asked = params.get('see');
  useEffect(() => {
    if (!asked || !book || !skills) return;
    const row = rowOf(skills.you, asked);
    const step = report.steps?.find((s) => s.key === asked);
    if (row) setSeeing({ who: 'you', measure: row.key, title: row.name, say: row.say, events: row.worst?.length ? row.worst : row.best });
    else if (step?.proof?.length) show(book.byId[step.proof[0].rally]);
    setParams((p) => { p.delete('see'); return p; }, { replace: true, preventScrollReset: true });
  }, [asked, book, skills]); // eslint-disable-line react-hooks/exhaustive-deps
  const openSkill = (name) => go('body', () => document.getElementById(`skill-${name}`)?.scrollIntoView({ block: 'start' }));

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
  const parts = {
    summary: (
      <>
        {owner && (!match.artifacts?.book || !match.artifacts?.skills) && report.rallies.length > 0 && (
          <Notice title="NetCord can do more now" text="Both players in 3D, six skills measured, and what to work on. The video does not have to be read again for that, it takes a few minutes.">
            <Button onClick={() => onRead({ analyzeOnly: true })}><RefreshCw /> Work it out</Button>
          </Notice>
        )}
        <SummaryHead match={match} report={report} names={names} />
        {book && skills && <NextSteps steps={report.steps} match={match} book={book} names={names} skills={skills} see={setSeeing} onPick={show} exercises={paper !== 'player'} />}
        {skills && sees('skills') && paper !== 'player' && <SixSkills skills={skills} names={names} onOpen={openSkill} />}
        {skills && <Strong rows={skills.you?.strong} names={names} see={setSeeing} />}
        <CoachNote match={match} />
        {paper === 'player' && book && skills && <TrainingSheet steps={report.steps} match={match} book={book} names={names} skills={skills} />}
      </>
    ),
    rallies: (
      <>
        <ScoreBoard match={match} book={book} names={names} active={active} onPick={show} onFixed={onChange} />
        {video}
      </>
    ),
    body: skills && <BodyTab names={names} skills={skills} see={setSeeing} />,
    game: (
      <>
        <Notes report={report} names={names} />
        <Mistakes book={book} names={names} onPick={show} />
        <Tempo book={book} names={names} active={active} onPick={show} />
        <Style book={book} names={names} onPick={show} />
        <FavouriteShots report={report} names={names} />
        <Movement match={match} report={report} names={names} />
      </>
    ),
    coach: (
      <>
        <Level book={book} names={names} />
        <RallyTable report={report} book={book} names={names} />
        <HowSure match={match} report={report} book={book} names={names} onCheck={onCheck} />
        <CoachDetails match={match} report={report} names={names} />
      </>
    ),
  };
  return (
    <div data-paper={paper || undefined}>
      {tabs.length > 1 && <Tabs tabs={tabs} active={part} onPick={(key) => go(key)} />}
      {tabs.filter((t) => opened.has(t.key) || t.key === part || paper).map((t) => (
        <div key={t.key} role="tabpanel" aria-label={t.title} className={cn(t.key !== part && 'hidden', t.key === 'summary' || paper === 'coach' ? 'print:block' : 'print:hidden')}>{parts[t.key]}</div>
      ))}
      {seeing && book && <SeeStroke match={match} book={book} names={names} skills={skills} {...seeing} onClose={() => setSeeing(null)} />}
    </div>
  );
}
