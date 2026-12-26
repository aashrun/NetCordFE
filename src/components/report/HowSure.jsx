import { Lightbulb } from 'lucide-react';
import Section from './Section.jsx';
import CameraPlace from '../court/CameraView.jsx';
import { Button } from '../ui/button.jsx';
import { cn } from '../../lib/utils.js';
import { clock } from '../../lib/words.js';

const GRADE = {
  great: 'A very good camera place',
  good: 'A good camera place',
  fair: 'A usable camera place',
  poor: 'A difficult camera place',
};
const LEVEL = { high: { word: 'Close', bars: 3 }, medium: { word: 'Fairly close', bars: 2 }, low: { word: 'Rough', bars: 1 } };

const inWords = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// The camera report gives the typical error; half as much again covers most cases.
const within = (v, step, least) => (v == null ? null : Math.max(least, Math.ceil((1.5 * v) / step) * step));

const offBy = (mine, theirs, unit) => {
  if (mine == null) return 'could not be checked';
  return theirs == null || mine === theirs ? `within about ${mine}${unit}` : `within about ${mine}${unit} for you, ${theirs}${unit} for the opponent`;
};

function Row({ label, level, text, children }) {
  const l = LEVEL[level] || LEVEL.low;
  return (
    <div className="flex items-center gap-4 border-b border-border py-3.5 last:border-b-0 print:py-2">
      <span className="flex shrink-0 items-end gap-[3px]" role="img" aria-label={l.word}>
        {[8, 13, 18].map((h, i) => (
          <span key={h} style={{ height: h }} className={cn('w-[5px] rounded-sm', i < l.bars ? 'bg-foreground' : 'bg-foreground/20')} />
        ))}
      </span>
      <div className="min-w-0">
        <p className="text-base font-semibold text-foreground">{label}</p>
        <p className="text-sm text-muted-foreground">{l.word}: {text}</p>
        {children}
      </div>
    </div>
  );
}

// The score and what happened, held against matches in which that is known.
function scoreRow(book) {
  const { serves, server, both = server } = book.fits; // both: who serves and from which side
  const sure = book.games.length > 0 && book.games.every((g) => g.sure >= 0.8);
  return { level: sure ? 'high' : 'low', text: sure ? `the serves fit it ${both === serves ? `all ${serves} times` : `${both} of ${serves} times`}` : 'other scores fit the serves, too. Tell us how it ended, then we know' };
}

// The names of the strokes, and what somebody has checked. (Held against what experts and the player saw: docs/measured.json.)
function namesText({ open, checked, right }) {
  return [
    'about 9 of 10 are right, and forehand or backhand in 97 of 100',
    checked > 0 && `${checked} of the least sure ones were checked by hand, NetCord had read ${right} of them right`,
    open > 0 && `${open} are not sure`,
  ].filter(Boolean).join('. ');
}

// onCheck: somebody wants to look at the strokes that are not sure; null: they cannot.
export default function HowSure({ match, report, book, names, onCheck = null }) {
  const view = match.court?.report;
  if (!view) return null;
  const { you: me, them: op } = report.expected;
  const cam = view.camera || {};
  const seen = view.visible || {};
  const hidden = seen.corners_hidden || [];
  const where = [
    `The camera stood ${cam.height_m} m high`,
    cam.to_court_m >= 0.3 ? `${cam.to_court_m} m from the court` : 'right at the edge of the court',
    cam.place,
  ].filter(Boolean).join(', ');
  const picture = `It saw ${seen.court_percent}% of the court. ${seen.lines_seen ? `${seen.lines_seen} of its ${seen.lines_total} lines were` : 'None of its lines was'} clear enough to measure${
    hidden.length ? `. ${hidden.length === 1 ? 'One corner was' : `${hidden.length} corners were`} outside the picture, so we worked out where ${hidden.length === 1 ? 'it is' : 'they are'} from the rest of the lines` : ''}.`;
  const self = names.you === 'You';
  const swap = (t) => (self ? t : t.replace('for you', `for ${names.short}`));

  const ends = match.stats?.ends;
  const changes = ends?.changes || [];
  const alike = ends?.alike && (match.meta?.duration_sec ?? 0) >= 300;       // too short for a change of ends: nothing to say

  return (
    <Section title="How exact are these numbers?" sub={view.note}>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] print:grid-cols-2 print:gap-x-8">
        <div className="keep-together">
          <h3 className="text-xl font-bold text-foreground print:text-base">{GRADE[view.grade] || GRADE.fair}</h3>
          <p className="mt-2 text-base leading-7 text-foreground/85 print:text-sm print:leading-5">{where}. {picture}</p>
          {cam.x_m != null && (
            <>
              <div className="mt-5 rounded-xl bg-background p-5 print:border print:border-border print:p-3">
                <CameraPlace report={view} className="mx-auto block max-h-[440px] w-full print:max-h-[220px]" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                From above and from the side, drawn to scale. Green: what the camera saw.{hidden.length ? ' Yellow rings: corners outside the picture.' : ''}
              </p>
            </>
          )}
        </div>
        <div className="keep-together">
          <div>
            {book?.points.length > 0 && (
              <>
                <Row label="The score" {...scoreRow(book)} />
                <Row label="How a rally ended" level="medium" text="right in 5 of 6 rallies of matches where it is known" />
                <Row label="The names of the strokes" level="medium" text={namesText(report.check || {})}>
                  {onCheck && report.check?.open > 0 && <Button variant="outline" className="mt-2.5 h-9 rounded-full px-4 print:hidden" onClick={onCheck}>Check them</Button>}
                </Row>
              </>
            )}
            <Row label={self ? 'Where you stood' : 'Where the players stood'} level={view.trust?.places} text={offBy(within(me.position_cm, 5, 10), within(op.position_cm, 5, 10), ' cm')} />
            <Row label={self ? 'How far you ran' : 'How far they ran'} level={view.trust?.distance} text={offBy(within(me.distance_percent, 1, 5), within(op.distance_percent, 1, 5), '%')} />
            <Row label={self ? 'How fast you were' : 'How fast they were'} level={view.trust?.speed} text={offBy(within(me.speed_percent, 1, 5), within(op.speed_percent, 1, 5), '%')} />
          </div>
          {changes.length > 0 && (
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {self ? 'You' : 'The players'} changed ends at {inWords(changes.map(clock))}. We know both players by their clothes, so every number stays with the right person.
            </p>
          )}
          {alike && (
            <p className="mt-4 rounded-lg bg-warning-subtle px-4 py-3 text-sm leading-6 text-foreground">
              Both players wear nearly the same clothes. If they changed ends in this video, we could not see it, and the numbers of the two are mixed up.
            </p>
          )}
          {view.converted > 0 && (
            <p className="mt-4 rounded-lg bg-warning-subtle px-4 py-3 text-sm leading-6 text-foreground">
              About {view.converted} of 10 pictures in this video only show the one before once more. It was converted or recorded from a screen, so strokes are missing in this report.
            </p>
          )}
          {book?.points.length > 0 && (
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Who won a rally: the one who serves next, and from the side the score says. Both have to fit. The speed of the shuttle off the racket is good to about 10%.
            </p>
          )}
          {!book && !report.strokes.trusted && report.facts.rallies > 0 && (
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              We do not name the shots (smash, drop, clear …) in this match. From this camera the names would be wrong too often.
            </p>
          )}
          {view.tips?.length > 0 && (
            <div className="mt-6 print:mt-3">
              <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
                <Lightbulb className="h-[18px] w-[18px] text-warning" strokeWidth={2.2} /> For your next video
              </h3>
              <ul className="mt-2 grid gap-2">
                {view.tips.map((t) => <li key={t} className="text-[15px] leading-6 text-foreground/85 print:text-sm print:leading-5">{swap(t)}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
