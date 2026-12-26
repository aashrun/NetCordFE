import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Maximize2, Undo2, ZoomIn } from 'lucide-react';
import Clip from '../body/Clip.jsx';
import Dialog from '../ui/dialog.jsx';
import { Button } from '../ui/button.jsx';
import { correctStrokes } from '../../lib/api.js';
import { scoreOf } from '../../lib/book.js';
import { SWINGS, namesFor, swingOf, swingOpen } from '../../lib/strokes.js';
import { useSlowMotion } from '../../lib/useSlowMotion.js';
import { cn } from '../../lib/utils.js';
import { STROKE_MEANING, plural } from '../../lib/words.js';

const BEFORE = 0.7;                     // s of the video before the hit ...
const [LEAST, MOST] = [0.9, 1.8];       // ... and after it, long enough to see where the shuttle goes

function Name({ name, on, tag, onPick }) {
  return (
    <button
      type="button" aria-pressed={on} onClick={() => onPick(name)}
      className={cn('flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors', on ? 'border-brand-ink bg-brand-subtle' : 'border-border hover:border-foreground/50')}
    >
      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-brand-ink bg-brand-ink text-background' : 'border-border')}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold leading-6 text-foreground first-letter:uppercase">{name}</span>
        <span className="block text-[14px] leading-5 text-muted-foreground">{STROKE_MEANING[name]}</span>
      </span>
      {tag && <span className="shrink-0 text-[13px] text-muted-foreground">{tag}</span>}
    </button>
  );
}

const Pill = ({ on, onClick, children }) => (
  <button
    type="button" aria-pressed={on} onClick={onClick}
    className={cn('h-10 rounded-full border px-4 text-[15px] font-semibold transition-colors first-letter:uppercase', on ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-foreground/60')}
  >
    {children}
  </button>
);

// The moment in the video, from before the hit until the shuttle has arrived: the whole court, or close up.
function Moment({ match, stroke }) {
  const video = useRef(null);
  const [close, setClose] = useState(swingOpen(stroke) && stroke.sure !== 'low');
  const to = Math.min(MOST, Math.max(LEAST, (stroke.sec || 0) + 0.25));
  const { t } = useSlowMotion({ video, zero: stroke.t, from: -BEFORE, to, stop: 0, speed: close ? 0.35 : 0.6, hold: 450 });
  const far = match.playerSide === 'far';
  const Icon = close ? Maximize2 : ZoomIn;
  return (
    <div>
      <Clip
        ref={video} src={match.artifacts.sourceVideo} live={close ? match.artifacts.live : null} side={(stroke.by === 'you') === far ? 'far' : 'near'}
        zero={stroke.t} from={-BEFORE} to={to} t={t} className="aspect-video w-full"
      />
      <button type="button" onClick={() => setClose(!close)} className="mt-2.5 inline-flex h-9 items-center gap-2 text-[14px] font-semibold text-muted-foreground hover:text-foreground">
        <Icon className="h-4 w-4" />{close ? 'Show the whole court' : 'Show the player close up'}
      </button>
    </div>
  );
}

function Question({ match, names, point, stroke, onAnswer, onSkip, onUndo, many }) {
  const [name, setName] = useState(stroke.name);
  const [swing, setSwing] = useState(swingOf(stroke));
  const [all, setAll] = useState(false);
  const read = stroke.was || [stroke.name, swingOf(stroke)];                             // as NetCord had read it
  const likely = [...new Set([read[0], stroke.or, stroke.name].filter(Boolean))];
  const same = name === stroke.name && swing === swingOf(stroke);
  const go = useRef(null);
  useEffect(() => go.current?.focus(), []);
  return (
    <div className="grid gap-x-8 gap-y-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <Moment match={match} stroke={stroke} />
      </div>
      <div className="min-w-0">
        <p className="pr-12 text-[14px] text-muted-foreground">
          At {scoreOf(point.before)}, stroke {stroke.n + 1}: <span className={cn('font-semibold', stroke.by === 'you' ? 'text-you' : 'text-them')}>{names[stroke.by]}</span>
        </p>
        <h2 className="display-title mt-1 text-[26px] text-foreground">What was this stroke?</h2>
        {!all && (
          <div className="mt-4 grid gap-2">
            {likely.map((v) => <Name key={v} name={v} on={v === name} tag={v === read[0] ? 'NetCord says' : null} onPick={setName} />)}
            <button type="button" onClick={() => setAll(true)} className="justify-self-start py-1.5 text-[15px] font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">It was another stroke</button>
          </div>
        )}
        {all && (
          <div className="mt-4 grid gap-4">
            {namesFor(stroke).map(([where, list]) => (
              <div key={where}>
                <p className="mb-2 text-[14px] text-muted-foreground">{where}</p>
                <div className="flex flex-wrap gap-2">{list.map((v) => <Pill key={v} on={v === name} onClick={() => setName(v)}>{v}</Pill>)}</div>
              </div>
            ))}
          </div>
        )}
        {stroke.n > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-[14px] text-muted-foreground">Played with</p>
            <div className="flex flex-wrap gap-2">{SWINGS.map(([key, label]) => <Pill key={key} on={key === swing} onClick={() => setSwing(key)}>{label}</Pill>)}</div>
          </div>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button ref={go} size="xl" disabled={!many && same && Boolean(stroke.was)} onClick={() => onAnswer({ name, hand: stroke.n > 0 ? swing : null }, same)}>{same ? 'Yes, that is right' : 'Save it'}</Button>
          {many && <Button variant="ghost" className="h-12 rounded-full px-5 text-base" onClick={onSkip}>I cannot tell</Button>}
          {!many && stroke.was && <Button variant="ghost" className="h-12 rounded-full px-5 text-base" onClick={onUndo}><Undo2 /> Take it back</Button>}
        </div>
      </div>
    </div>
  );
}

// Somebody who knows badminton puts strokes right, one after the other. What they say counts as sure, and every number of the
// report follows. events: [{ rally, n }]; onFixed: the new parts of the match (lib/useMatch.js, change).
export default function CheckStrokes({ match, book, names, events, onFixed, onClose }) {
  const [list] = useState(() => events.map((e) => { const point = book.byId[e.rally]; return { point, stroke: point?.strokes.find((s) => s.n === e.n) }; }).filter((e) => e.stroke));
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [state, setState] = useState(null);                                              // null | 'counting' | 'done' | { error }
  const many = list.length > 1;
  const near = match.playerSide !== 'far';
  const about = ({ stroke }) => ({ t: stroke.t, by: (stroke.by === 'you') === near ? 'near' : 'far' });

  const send = async (all) => {
    if (!all.length) { onClose(); return; }
    setState('counting');
    try {
      onFixed(await correctStrokes(match.id, all.map((a) => a.said)));
      if (many) setState('done'); else onClose();
    } catch (e) {
      setState({ error: e.message });
    }
  };
  const next = (all) => { setAnswers(all); if (i + 1 < list.length) setI(i + 1); else send(all); };
  const now = list[i];
  if (!now) return null;
  const changed = answers.filter((a) => !a.same).length;

  return (
    <Dialog title="Check the strokes" onClose={() => (state || !answers.length ? onClose() : send(answers))}>
      {many && !state && (
        <div className="flex gap-1 pl-5 pr-16 pt-[30px] sm:pl-7" role="progressbar" aria-valuenow={i} aria-valuemin={0} aria-valuemax={list.length} aria-label="Strokes checked">
          {list.map((e, k) => <span key={`${e.point.id}:${e.stroke.n}`} className={cn('h-1 flex-1 rounded-full', k < i ? 'bg-brand-ink' : k === i ? 'bg-foreground' : 'bg-border')} />)}
        </div>
      )}
      {!state && (
        <Question
          key={i} match={match} names={names} point={now.point} stroke={now.stroke} many={many}
          onAnswer={(said, same) => next([...answers, { said: { ...about(now), ...said }, same }])}
          onSkip={() => next(answers)} onUndo={() => send([{ said: about(now), same: false }])}
        />
      )}
      {state && (
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 px-8 py-14 text-center" role="status">
          {state === 'counting' && <><Loader2 className="h-8 w-8 animate-spin text-brand-ink" /><p className="display-title text-[24px]">Counting the match again</p><p className="text-[15px] text-muted-foreground">It takes about ten seconds.</p></>}
          {state === 'done' && (
            <>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-brand-foreground"><Check className="h-7 w-7" strokeWidth={3} /></span>
              <p className="display-title text-[24px]">{plural(answers.length, 'stroke')} checked</p>
              <p className="max-w-sm text-[15px] leading-6 text-muted-foreground">{changed ? `${changed} of them ${changed === 1 ? 'was' : 'were'} wrong. Every number of the report has followed.` : 'NetCord had all of them right.'}</p>
              <Button size="xl" className="mt-2" onClick={onClose}>Back to the report</Button>
            </>
          )}
          {state.error && <><p className="text-[17px] text-danger" role="alert">{state.error}</p><Button className="h-11 rounded-full px-6" onClick={() => send(answers)}>Try again</Button></>}
        </div>
      )}
    </Dialog>
  );
}
