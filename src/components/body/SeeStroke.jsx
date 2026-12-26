import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Layers, Pause, Play, Users, X } from 'lucide-react';
import Clip from './Clip.jsx';
import Stage from './Stage.jsx';
import Dialog from '../ui/dialog.jsx';
import { Button } from '../ui/button.jsx';
import { P, bestAt, bestHit, bodyAt, kindOf, loadBest, loadBodies, mirrored } from '../../lib/body.js';
import { scoreOf, strokeName } from '../../lib/book.js';
import { SHOWN, otherSide, rowOf, told } from '../../lib/skills.js';
import { useSlowMotion } from '../../lib/useSlowMotion.js';
import { cn } from '../../lib/utils.js';
import { inSentence } from '../../lib/words.js';

const [FROM, TO] = [-0.75, 0.6];
const TALL = 1.75;

const spin = (p) => [6.1 - p[0], 13.4 - p[1], p[2]];
const fits = (row, value) => (row.better > 0 ? value >= row.low : row.better < 0 ? value <= row.high : value >= row.low && value <= row.high);

// What can be said about this one stroke: every measure of its kind that was seen in it, held against the best.
function checksOf(player, family, numbers) {
  return Object.entries(SHOWN).filter(([, v]) => v.family === family && v.key && numbers?.[v.key] != null).map(([key, v]) => {
    const row = rowOf(player, key);
    if (row?.low == null) return null;
    const value = numbers[v.key] * row.times;
    const yes = row.key === 'foot_racket_leg' ? value > 50 : fits(row, value);
    return { key, row, value, yes, said: row.key === 'foot_racket_leg' ? null : told(value, row.unit, row.digits) };
  }).filter(Boolean);
}

function useFilm(match, rally) {
  const [film, setFilm] = useState(undefined);
  const url = match.artifacts?.bodies?.replace('{rally}', rally);
  useEffect(() => {
    let gone = false;
    setFilm(undefined);
    if (url) loadBodies(url).then((d) => { if (!gone) setFilm(d); }); else setFilm(null);
    return () => { gone = true; };
  }, [url]);
  return film;
}

function useBest() {
  const [best, setBest] = useState(null);
  useEffect(() => { let gone = false; loadBest().then((d) => { if (!gone) setBest(d); }); return () => { gone = true; }; }, []);
  return best;
}

function Tool({ on, onClick, icon: Icon, children }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={on}
      className={cn('flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-[14px] font-semibold transition-colors', on ? 'bg-foreground text-background' : 'text-foreground hover:border-foreground/60')}
    >
      <Icon className="h-4 w-4" />{children}
    </button>
  );
}

// One stroke, seen from everywhere: the video close up, the player in 3D, and next to them one of the best with the same stroke.
export function StrokeViewer({ match, book, names, skills, who = 'you', rally, n, measure = null, title, say }) {
  const video = useRef(null);
  const [key, setKey] = useState(measure);
  const [together, setTogether] = useState(false);
  const point = book.byId[rally];
  const stroke = point?.strokes.find((s) => s.n === n);
  const view = SHOWN[key] || { family: 'own', at: 0, limbs: [] };
  const waits = view.family === 'wait' || measure === 'fool_other';
  const side = (who === 'you') === (measure !== 'fool_other') ? match.playerSide || 'near' : match.playerSide === 'far' ? 'near' : 'far';
  const person = measure === 'fool_other' ? (who === 'you' ? 'them' : 'you') : who;
  const player = skills?.[person];
  const film = useFilm(match, rally);
  const best = useBest();
  const kept = film?.strokes.find((s) => s.n === n);
  const zero = (stroke?.t ?? 0) + (kept?.hit?.t || 0);
  const kind = view.best === false ? null : waits ? 'ready' : kindOf(stroke);
  const left = book.players[person]?.hand === 'left';
  const back = !waits && stroke?.hand === 'backhand';
  const [turn, setTurn] = useState((back ? -0.95 : 0.95) * (left ? -1 : 1));
  const clock = useSlowMotion({ video, zero, from: FROM, to: TO, stop: view.at });
  const { t } = clock;

  // everything is drawn around the place where the hips were at the hit
  const turned = match.playerSide === 'far';
  const place = useMemo(() => {
    if (!film) return null;
    for (const dt of [0, 0.05, -0.05, 0.12, -0.12]) {
      const x = bodyAt(film, side, zero + dt, turned !== (person === 'them'));
      if (x) return [(x[P.hipL][0] + x[P.hipR][0]) / 2, (x[P.hipL][1] + x[P.hipR][1]) / 2];
    }
    return null;
  }, [film, side, zero, turned, person]);
  const flip = turned !== (person === 'them');                                            // the far person of the book is turned around
  const here = (p) => p && [p[0] - place[0], p[1] - place[1], p[2]];
  const pose = place ? bodyAt(film, side, zero + t, flip)?.map(here) : null;
  const hit = place && !waits && kept?.hit ? here(flip ? spin(kept.hit.at) : kept.hit.at) : null;
  const tall = player?.tall || TALL;
  const example = best && kind && best.kinds[kind] ? bestAt(best, kind, t, tall) : null;
  const theirHit = example && bestHit(best, kind, tall);

  const checks = useMemo(() => checksOf(player, view.family, kept?.[view.family]), [player, view.family, kept]);
  const check = checks.find((c) => c.key === key);
  const limbs = left ? view.limbs.map(otherSide) : view.limbs;
  const near = Math.abs(t - view.at) < 0.16;
  const you = person === 'you' ? names.you : names.them;
  const bodies = [
    pose && { key: 'one', pose, hit, left, colour: `hsl(var(--${person}))`, name: you, marked: near && check && !check.yes ? limbs : [], said: near ? check?.said : null },
    example && { key: 'best', pose: left ? mirrored(example) : example, hit: theirHit && (left ? [-theirHit[0], theirHit[1], theirHit[2]] : theirHit), left, colour: 'hsl(var(--best))', name: 'One of the best', marked: [] },
  ].filter(Boolean);
  const source = match.artifacts?.sourceVideo;
  if (!stroke) return null;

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
        {source && <Clip ref={video} src={source} live={match.artifacts?.live} side={side} zero={zero} from={FROM} to={TO} t={t} shape={0.92} className="max-h-[56vh] w-full max-lg:aspect-[4/3]! lg:h-[430px]" />}
        <div className="relative min-w-0 overflow-hidden rounded-xl bg-stage">
          {bodies.length ? <Stage bodies={bodies} t={t} turn={turn} onTurn={setTurn} together={together && bodies.length > 1} mark={near ? view.mark : null} height={430} />
            : <p className="flex h-[430px] items-center justify-center px-8 text-center text-[15px] text-muted-foreground">{film === undefined ? 'Loading …' : 'The body could not be seen well enough in this moment. The video shows it.'}</p>}
          {bodies.length > 0 && <p className="pointer-events-none absolute left-4 top-3 text-[13px] text-muted-foreground">Drag to walk around</p>}
        </div>
      </div>

      <div className="px-5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button size="icon" className="h-10 w-10 rounded-full" aria-label={clock.playing ? 'Stop' : 'Play'} onClick={() => clock.setPlaying(!clock.playing)}>
            {clock.playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}
          </Button>
          <div className="relative min-w-[180px] flex-1">
            <input
              type="range" min={FROM} max={TO} step="0.01" value={t} aria-label="Moment of the stroke" onChange={(e) => clock.seek(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[hsl(var(--brand-ink))]"
            />
            <span className="pointer-events-none absolute top-6 -translate-x-1/2 text-[12px] font-semibold text-muted-foreground" style={{ left: `${(100 * (0 - FROM)) / (TO - FROM)}%` }}>{waits ? 'they hit' : 'the hit'}</span>
          </div>
          {bodies.length > 1 && <Tool on={together} onClick={() => setTogether(!together)} icon={together ? Users : Layers}>{together ? 'Next to each other' : 'On top of each other'}</Tool>}
        </div>
      </div>

      {checks.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2 px-5 pb-6 sm:px-7" aria-label="This stroke next to the best">
          {checks.map((c) => (
            <li key={c.key}>
              <button
                type="button" onClick={() => { setKey(c.key); clock.setPlaying(true); }} aria-pressed={c.key === key}
                className={cn('flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors', c.key === key ? 'border-foreground bg-muted' : 'border-border hover:border-foreground/50')}
              >
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', c.yes ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning')}>
                  {c.yes ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span>
                  <span className="block text-[15px] font-semibold leading-5 text-foreground">{c.row.name}</span>
                  {c.said && <span className="block text-[13px] leading-5 text-muted-foreground"><span className="tabular-nums text-foreground/85">{c.said}</span> · the best {told(c.row.low, c.row.unit, c.row.digits)} to {told(c.row.high, c.row.unit, c.row.digits)}</span>}
                </span>
              </button>
            </li>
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
