import { useState } from 'react';
import Section from '../report/Section.jsx';
import PlayerSwitch from './PlayerSwitch.jsx';
import TempoBars from './TempoBars.jsx';
import { cn } from '../../lib/utils.js';

const FEW = 4;               // rallies a kind of point needs before it is shown
const LABEL = {
  ahead: 'Leading by 2 or more', behind: 'Trailing by 2 or more', long: 'Long rallies, 10 strokes and more', short: 'Short rallies, up to 4 strokes', tired: 'Right after a long rally', serving: 'Serving',
};
// "at the end of a game (from 15 on)" -> "End of a game (from 15 on)"
const labelOf = (kind) => LABEL[kind.key] || kind.words.replace(/^(at|in) the ./, (t) => t.at(-1).toUpperCase());
const MEASURE = {
  feet: { button: 'On the feet', show: (v) => `${v.toFixed(2)} m/s`, more: 'faster', less: 'slower', what: 'Metres per second, from the return of the serve on.' },
  early: { button: 'At the shuttle', show: (v) => `${Math.round(v * 100)}%`, say: (v) => `after ${Math.round(v * 100)}% of its flight`, more: 'later', less: 'earlier', what: 'How much of the flight of the shuttle had passed when it was hit. The less, the earlier.' },
};

function sentence(say, who, names) {
  const m = MEASURE[say.measure];
  const show = m.say || m.show;
  const self = who === 'you' && names.you === 'You';
  const name = self ? 'You were' : `${names[who] === 'Opponent' ? 'The opponent' : names[who]} was`;
  const how = say.measure === 'feet' ? `${say.more ? m.more : m.less} on ${self ? 'your' : 'their'} feet` : `${say.more ? m.more : m.less} at the shuttle`;
  return `${name} ${how} ${say.words}: ${show(say.here)}, otherwise ${show(say.else)}.`;
}

// One kind of points against the average of all of them.
function Kind({ kind, mean, widest, measure, colour, stands }) {
  const v = kind[measure];
  const off = (v - mean) / widest;                       // -1 .. 1
  return (
    <li className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_74px] items-center gap-3 border-b border-border/70 py-2.5 last:border-b-0 print:py-1">
      <span className={cn('text-[15px] leading-5 print:text-[11px] print:leading-4', stands ? 'font-bold text-foreground' : 'text-foreground/85')}>
        {labelOf(kind)} <span className="font-medium text-muted-foreground">· {kind.n}</span>
      </span>
      <span className="relative h-4" aria-hidden="true">
        <span className="absolute inset-y-[-6px] left-1/2 w-px bg-foreground/30" />
        <span className={cn('absolute inset-y-[3px] rounded-[3px]', colour, !stands && 'opacity-45')} style={off >= 0 ? { left: '50%', width: `${Math.max(1, off * 50)}%` } : { right: '50%', width: `${Math.max(1, -off * 50)}%` }} />
      </span>
      <span className="numbers text-right text-[15px] text-foreground print:text-[11px]">{MEASURE[measure].show(v)}</span>
    </li>
  );
}

// "On what kind of points was I slow, and was I fast at the end of the game?"
export default function Tempo({ book, names, active, onPick }) {
  const [who, setWho] = useState('you');
  const [measure, setMeasure] = useState('feet');
  const tempo = book?.players[who]?.tempo;
  if (!tempo || tempo.feet == null) return null;
  const kinds = Object.entries(tempo.kinds).map(([key, k]) => ({ key, ...k })).filter((k) => k.n >= FEW && k[measure] != null);
  const mean = tempo[measure];
  const widest = Math.max(1e-6, ...kinds.map((k) => Math.abs(k[measure] - mean)), 0.12 * mean);
  const says = tempo.says.map((s) => ({ ...s, words: tempo.kinds[s.kind].words }));
  const stands = new Set(says.filter((s) => s.measure === measure).map((s) => s.kind));

  return (
    <Section title="Fast and slow" sub="In which points somebody was quick on their feet and early at the shuttle, and in which not.">
      <div className="keep-with-next mb-7 max-w-3xl print:mb-3">
        {says.length
          ? says.map((s) => <p key={s.kind + s.measure} className="text-xl font-bold leading-8 text-foreground print:text-sm print:leading-5">{sentence(s, who, names)}</p>)
          : <p className="text-xl font-bold leading-8 text-foreground print:text-sm print:leading-5">No kind of point stands out. {who === 'you' && names.you === 'You' ? 'You were' : `${names[who] === 'Opponent' ? 'The opponent' : names[who]} was`} about as fast in all of them.</p>}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3 print:hidden">
        <PlayerSwitch who={who} onChange={setWho} names={names} label="Whose speed?" />
        <div className="flex gap-1" role="group" aria-label="Which speed?">
          {Object.entries(MEASURE).map(([key, m]) => (
            <button key={key} type="button" aria-pressed={measure === key} onClick={() => setMeasure(key)} className={cn('h-9 rounded-full px-4 text-[13px] font-semibold', measure === key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>{m.button}</button>
          ))}
        </div>
      </div>
      <div className="keep-together grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] print:grid-cols-2 print:gap-x-8">
        <TempoBars book={book} rows={tempo.rallies} measure={measure} mean={mean} show={MEASURE[measure].show} who={who} names={names} active={active} onPick={onPick} what={MEASURE[measure].what} />
        <ul className="min-w-0">{kinds.map((k) => <Kind key={k.key} kind={k} mean={mean} widest={widest} measure={measure} colour={who === 'you' ? 'bg-you' : 'bg-them'} stands={stands.has(k.key)} />)}</ul>
      </div>
    </Section>
  );
}
