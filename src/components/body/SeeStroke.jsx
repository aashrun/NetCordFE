import { useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Layers, Pause, Play, Users, X } from 'lucide-react';
import Clip from './Clip.jsx';
import Stage from './Stage.jsx';
import { SpotCourt } from '../skills/WaitCourt.jsx';
import Dialog from '../ui/dialog.jsx';
import { Button } from '../ui/button.jsx';
import { scoreOf, strokeName } from '../../lib/book.js';
import { SHOWN, rowOf, toldRange } from '../../lib/skills.js';
import { useSlowMotion } from '../../lib/useSlowMotion.js';
import { ownBest, useStroke } from '../../lib/useStroke.js';
import { cn } from '../../lib/utils.js';
import { inSentence } from '../../lib/words.js';

const [FROM, TO] = [-0.75, 0.6];

function Tool({ onClick, icon: Icon, children }) {
  return (
    <button
      type="button" onClick={onClick}
      className="flex h-10 items-center gap-2 rounded-full border border-border px-4 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground/60"
    >
      <Icon className="h-4 w-4" />{children}
    </button>
  );
}

// One thing about this stroke: is it like with the best?
function CheckItem({ check: { row, yes, said }, on, onClick }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={on}
      className={cn('flex h-full w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors', on ? 'border-foreground bg-muted' : 'border-border hover:border-foreground/50')}
    >
      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', yes ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning')}>
        {yes ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      <span>
        <span className="block text-[15px] font-semibold leading-5 text-foreground">{row.name}</span>
        {said && (
          <span className="block text-[13px] leading-5 text-muted-foreground">
            <span className="tabular-nums text-foreground/85">{said}</span> · the best {toldRange(row.key, row)}
          </span>
        )}
      </span>
    </button>
  );
}

// Whom the player is seen next to
function Beside({ options, value, onChange }) {
  return (
    <div className="flex rounded-full border border-border p-0.5" role="group" aria-label="Next to">
      {options.map(([key, label]) => (
        <button
          key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={cn('h-9 rounded-full px-4 text-[14px] font-semibold transition-colors', value === key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// One stroke, seen from everywhere: the video close up, the player in 3D, and next to them one of the best with the same stroke, or
// the one in which they did it well themselves.
export function StrokeViewer({ match, book, names, skills, who = 'you', rally, n, measure = null, title, say }) {
  const video = useRef(null);
  const [key, setKey] = useState(measure);
  const [together, setTogether] = useState(false);
  const [beside, setBeside] = useState('world');
  // where they stood is seen on a court, not next to another body
  const spot = key === 'foot_back' && skills?.[who]?.skills?.footwork?.places?.flatMap((p) => p.spots).find((s) => s.rally === rally && s.n === n);
  const well = spot || measure === 'fool_other' ? null : ownBest(rowOf(skills?.[who], key), rally, n);
  const world = SHOWN[key]?.best !== false;                                                // the best of the world can be shown for it
  const own = well && (beside === 'own' || !world) ? well : null;
  const { point, stroke, view, waits, side, zero, film, bodies: bodiesAt, checks, from } = useStroke({ match, book, names, skills, who, rally, n, measure: key, first: measure, own });
  const [turn, setTurn] = useState(from);
  const clock = useSlowMotion({ video, zero, from: FROM, to: TO, stop: view.at });
  const { t } = clock;
  if (!stroke) return null;
  const bodies = bodiesAt(t);
  const near = Math.abs(t - view.at) < 0.16;
  const source = match.artifacts?.sourceVideo;

  return (
    <div>
      <div className="px-5 pb-1 pr-16 pt-5 sm:px-7 sm:pt-6">
        <h2 className="display-title text-[24px] text-foreground sm:text-[28px]">{title}</h2>
        {say && <p className="mt-2 max-w-3xl text-[17px] leading-7 text-foreground/85">{say}</p>}
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          At {scoreOf(point.before)} · {waits ? `${inSentence(stroke.by, names)} hit${stroke.by === 'you' && names.you === 'You' ? '' : 's'}: ${strokeName(stroke)}` : strokeName(stroke)}
        </p>
      </div>
      <div className="grid gap-4 p-5 sm:px-7 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)]">
        {source && <Clip ref={video} src={source} live={match.artifacts?.live} side={side} zero={zero} from={FROM} to={TO} t={t} className="aspect-[4/3] w-full lg:aspect-auto lg:h-[430px]" />}
        <div className="relative min-w-0 overflow-hidden rounded-xl bg-stage">
          {bodies.length ? <Stage bodies={bodies} t={t} turn={turn} onTurn={setTurn} together={together && bodies.length > 1} mark={near ? view.mark : null} height={430} />
            : <p className="flex h-[430px] items-center justify-center px-8 text-center text-[15px] text-muted-foreground">{film === undefined ? 'Loading …' : 'The body could not be seen well enough in this moment. The video shows it.'}</p>}
          {bodies.length > 0 && <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">Drag to walk around</p>}
          {spot && <SpotCourt spot={spot} className="pointer-events-none absolute right-3 top-3 w-[104px] sm:right-6 sm:top-1/2 sm:w-[184px] sm:-translate-y-1/2" />}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 px-5 sm:px-7">
        <Button size="icon" className="h-11 w-11 rounded-full" aria-label={clock.playing ? 'Stop' : 'Play'} onClick={() => clock.setPlaying(!clock.playing)}>
          {clock.playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}
        </Button>
        <div className="relative min-w-[180px] flex-1">
          <input
            type="range" min={FROM} max={TO} step="0.01" value={t} aria-label="Moment of the stroke" onChange={(e) => clock.seek(Number(e.target.value))}
            className="block h-2 w-full cursor-pointer accent-[hsl(var(--brand-ink))]"
          />
          <span className="pointer-events-none absolute top-4 -translate-x-1/2 text-[12px] font-semibold text-muted-foreground" style={{ left: `${(100 * (0 - FROM)) / (TO - FROM)}%` }}>{waits ? 'they hit' : 'the hit'}</span>
        </div>
        {well && world && <Beside options={[['world', 'One of the best'], ['own', who === 'you' && names.you === 'You' ? 'Your best one' : 'Their best one']]} value={beside} onChange={setBeside} />}
        {bodies.length > 1 && <Tool onClick={() => setTogether(!together)} icon={together ? Users : Layers}>{together ? 'Next to each other' : 'On top of each other'}</Tool>}
      </div>

      {checks.length > 0 && (
        <ul className="mt-8 grid gap-2 px-5 pb-6 sm:grid-cols-2 sm:px-7 lg:grid-cols-3" aria-label="This stroke next to the best">
          {checks.map((c) => (
            <li key={c.key}><CheckItem check={c} on={c.key === key} onClick={() => { setKey(c.key); clock.setPlaying(true); }} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Several strokes that show the same thing, one after the other. events: [{ rally, n }]
export default function SeeStroke({ events, onClose, title, ...rest }) {
  const good = events.filter((e) => rest.book.byId[e.rally]?.strokes.some((s) => s.n === e.n));
  const [i, setI] = useState(0);
  const e = good[Math.min(i, good.length - 1)];
  if (!e) return null;
  return (
    <Dialog onClose={onClose} title={title}>
      <StrokeViewer key={`${e.rally}:${e.n}`} {...rest} title={title} rally={e.rally} n={e.n} />
      {good.length > 1 && (
        <div className="flex items-center justify-center gap-4 border-t border-border py-4">
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" aria-label="The one before" onClick={() => setI((i + good.length - 1) % good.length)}><ChevronLeft /></Button>
          <span className="numbers text-[15px] text-foreground">{i + 1} <span className="text-muted-foreground">of {good.length}</span></span>
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" aria-label="The next one" onClick={() => setI((i + 1) % good.length)}><ChevronRight /></Button>
        </div>
      )}
    </Dialog>
  );
}
