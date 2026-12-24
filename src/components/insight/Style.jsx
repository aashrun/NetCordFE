import Section from '../report/Section.jsx';
import ControlCourt from './ControlCourt.jsx';
import PointChips from './PointChips.jsx';
import { cn } from '../../lib/utils.js';
import { plural } from '../../lib/words.js';

const percent = (v) => `${Math.round(100 * v)}%`;

// "the best: 20 to 48%"
function Best({ level, name }) {
  const row = level?.rows.find((r) => r.key === name);
  return row ? <span className="text-muted-foreground"> The best: {Math.round(row.low * 100)} to {percent(row.high)}.</span> : null;
}

function Line({ value, children }) {
  return (
    <li className="flex gap-4 border-t border-border py-3.5 first:border-t-0 first:pt-0 print:gap-2 print:py-1.5">
      <span className="numbers w-[58px] shrink-0 text-2xl leading-7 text-foreground print:w-9 print:text-sm print:leading-4">{value}</span>
      <span className="text-[15px] leading-6 text-foreground/85 print:text-[11px] print:leading-4">{children}</span>
    </li>
  );
}

// A shuttle at the back, over the head: forehand, round the head or backhand.
function AtTheBack({ back, who }) {
  const all = back.forehand + back.round + back.backhand;
  if (!all) return null;
  const parts = [['forehand', 'forehand', 1], ['round', 'round the head', 0.6], ['backhand', 'backhand', 0.28]].filter(([k]) => back[k]);
  const { round, backhand } = back.corner;
  return (
    <div className="mt-5 print:mt-2">
      <p className="mb-2 text-[15px] font-semibold text-foreground print:mb-1 print:text-[11px]">Over the head at the back</p>
      <div className="flex h-8 gap-0.5 print:h-5">
        {parts.map(([k, word, strength]) => (
          <span
            key={k} title={`${back[k]} ${word}`} style={{ flexGrow: back[k], flexBasis: 0, background: `hsl(var(--${who}) / ${strength})` }}
            className={cn('numbers flex min-w-7 items-center justify-center rounded-[4px] text-[13px]', strength > 0.5 ? 'text-background' : 'text-foreground')}
          >
            {back[k]}
          </span>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground print:mt-1 print:gap-x-2.5 print:text-[10px]">
        {parts.map(([k, word, strength]) => <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: `hsl(var(--${who}) / ${strength})` }} />{word}</span>)}
      </p>
      {round + backhand > 0 && <p className="mt-2 text-[15px] leading-6 text-foreground/85 print:mt-1 print:text-[11px] print:leading-4">In the backhand corner: {round} round the head, {backhand} with the backhand.</p>}
    </div>
  );
}

function Player({ who, book, names, onPick }) {
  const { style, level } = book.players[who];
  const { box, base, dives, racketHand, atTheBack } = style;
  const self = who === 'you' && names.you === 'You';
  const they = self ? 'you' : 'they';
  return (
    <div className="keep-together min-w-0">
      <h3 className="mb-5 flex items-center gap-2 text-xl font-bold text-foreground print:mb-3 print:text-sm">
        <span className={cn('h-3 w-3 rounded-full', who === 'you' ? 'bg-you' : 'bg-them')} /> {names[who]}
        {racketHand?.hand && <span className="text-[15px] font-medium text-muted-foreground print:text-[11px]">{racketHand.hand}-handed</span>}
      </h3>
      <div className="grid gap-6 sm:grid-cols-[164px_minmax(0,1fr)] print:grid-cols-[96px_minmax(0,1fr)] print:gap-4">
        <ControlCourt who={who} box={box} name={names[who]} className="mx-auto block w-full max-w-[190px]" />
        <div className="min-w-0">
          <ul>
            {box.share != null && <Line value={percent(box.share)}>of the time {they} waited right behind the T after a shot to the net ({box.inBox} of {box.waits}).<Best level={level} name="box" /></Line>}
            {box.middleShare != null && <Line value={percent(box.middleShare)}>of the shots with time to choose went through the middle ({box.toMiddle} of {box.shots}).<Best level={level} name="middle" /></Line>}
            {base && <Line value={percent(base.back)}>of the time {they} were back within a metre of {self ? 'your' : 'their'} base, {base.depth.toFixed(1)} m from the net.<Best level={level} name="back" /></Line>}
            <Line value={dives.length}>{dives.length === 1 ? 'dive.' : 'dives.'}{dives.length > 0 && <PointChips className="mt-1.5" ids={dives.map((d) => d.point)} book={book} onPick={onPick} />}</Line>
          </ul>
          <AtTheBack back={atTheBack} who={who} />
        </div>
      </div>
    </div>
  );
}

// How somebody plays: the box game, the shots through the middle, backhand or round the head, dives.
export default function Style({ book, names, onPick }) {
  if (!book?.players.you?.style?.box?.zone || !book.points.length) return null;
  const strokes = plural(book.points.reduce((n, p) => n + p.strokes.length, 0), 'stroke');
  return (
    <Section title="How each of you plays" sub={`From ${strokes}. Squares: where a player waited after a shot to the net, full when right behind the T. Dots: where their shots went, full when through the middle.`}>
      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-2 print:grid-cols-2 print:gap-x-6">
        {['you', 'them'].map((who) => <Player key={who} who={who} book={book} names={names} onPick={onPick} />)}
      </div>
    </Section>
  );
}
