import Section from '../report/Section.jsx';
import { cn } from '../../lib/utils.js';

const show = {
  share: (v) => `${Math.round(100 * v)}%`,
  m: (v) => (v < 0.995 ? `${Math.round(100 * v)} cm` : `${v.toFixed(1)} m`),
  s: (v) => `${v.toFixed(2)} s`,
  'km/h': (v) => `${Math.round(v / 5) * 5} km/h`,
  cm: (v) => `${Math.round(v)} cm`,
  strokes: (v) => v.toFixed(1),
};

// What the place of a number next to the best says. Some numbers are neither good nor bad.
function verdict(row) {
  if (row.place === 'in' || row.place === 'above') return { text: 'like the best', tone: 'text-success' };
  if (row.better == null) return { text: row.value < row.low ? 'lower' : 'higher', tone: 'text-muted-foreground' };
  return row.place === 'near' ? { text: 'close', tone: 'text-foreground' } : { text: 'some way to go', tone: 'text-warning' };
}

// One number on a line: the band is where the best players of the world are.
function Row({ you, them, names }) {
  const row = you || them;
  const say = show[row.unit] || String;
  const values = [['them', them], ['you', you]].filter(([, r]) => r);
  const low = Math.min(row.low, ...values.map(([, r]) => r.value));
  const high = Math.max(row.high, ...values.map(([, r]) => r.value));
  const room = 0.12 * (high - low || 1);
  const x = (v) => ((v - low + room) / (high - low + 2 * room)) * 100;
  return (
    <li className="keep-together grid gap-x-10 gap-y-3 border-b border-border/70 py-4 last:border-b-0 md:grid-cols-[250px_minmax(0,1fr)_196px] print:grid-cols-[180px_minmax(0,1fr)_158px] print:gap-x-5 print:py-1.5">
      <div>
        <p className="text-base font-bold leading-6 text-foreground print:text-xs print:leading-4">{row.name}</p>
        <p className="text-[13px] leading-5 text-muted-foreground print:text-[10px] print:leading-4">{row.what}</p>
      </div>
      <div className="self-center">
        <div className="relative h-7">
          <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
          <div className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full bg-foreground/15" style={{ left: `${x(row.low)}%`, width: `${x(row.high) - x(row.low)}%` }} title={`The best: ${say(row.low)} to ${say(row.high)}`} />
          {values.map(([who, r]) => (
            <span
              key={who} title={`${names[who]}: ${say(r.value)}`} style={{ left: `${x(r.value)}%` }}
              className={cn('absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background', who === 'you' ? 'bg-you' : 'bg-them')}
            />
          ))}
        </div>
        <div className="relative h-4 text-[12px] leading-4 text-muted-foreground print:text-[9px]">
          <span className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums" style={{ left: `${Math.min(88, Math.max(12, x((row.low + row.high) / 2)))}%` }}>the best: {say(row.low)} to {say(row.high)}</span>
        </div>
      </div>
      <div className="grid content-center gap-1 text-[15px] print:gap-0 print:text-[11px]">
        {[['you', you], ['them', them]].filter(([, r]) => r).map(([who, r]) => {
          const v = verdict(r);
          return (
            <p key={who} className="flex items-baseline gap-2 whitespace-nowrap">
              <span className={cn('h-2 w-2 shrink-0 self-center rounded-full', who === 'you' ? 'bg-you' : 'bg-them')} />
              <span className="numbers text-foreground">{say(r.value)}</span>
              <span className={cn('text-[13px] font-medium print:text-[10px]', v.tone)}>{v.text}</span>
            </p>
          );
        })}
      </div>
    </li>
  );
}

// "Is this player a noob or a pro?": the same numbers as for the best players of the world.
export default function Level({ book, names }) {
  const [you, them] = ['you', 'them'].map((who) => book?.players[who]?.level);
  const keys = [...new Set([...(you?.rows || []), ...(them?.rows || [])].map((r) => r.key))];
  if (!keys.length) return null;
  const judged = (l, name) => l?.of > 0 && `${name}: ${l.within} of ${l.of}`;
  const left = you?.left || [];
  return (
    <Section
      className="print:mt-0 print:break-before-page"
      title="Next to the best in the world"
      sub="The grey band is where the best players are: 44 matches of world-class singles, counted the same way. The stronger the opponent, the harder these numbers are to keep."
    >
      <p className="mb-6 max-w-3xl text-xl font-bold leading-8 text-foreground print:mb-2 print:text-sm print:leading-5">
        Numbers that are already like theirs. {[judged(you, names.you), judged(them, names.them)].filter(Boolean).join(', ')}.
      </p>
      <ul>{keys.map((k) => <Row key={k} you={you?.rows.find((r) => r.key === k)} them={them?.rows.find((r) => r.key === k)} names={names} />)}</ul>
      {left.length > 0 && (
        <p className="mt-4 max-w-2xl text-[15px] leading-6 text-muted-foreground print:mt-2 print:text-[11px] print:leading-4">
          {left.join(' and ')} {left.length > 1 ? 'are' : 'is'} left out here. The best were filmed from high up, and your camera stood low: that is not exact enough to compare. From 3 m up it is.
        </p>
      )}
    </Section>
  );
}
