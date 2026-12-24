import Section from '../report/Section.jsx';
import EndingsCourt from './EndingsCourt.jsx';
import PointChips from './PointChips.jsx';
import { cn } from '../../lib/utils.js';
import { inSentence, plural } from '../../lib/words.js';

const KIND = { net: 'into the net', long: 'too long', wide: 'wide', short: 'serve too short' };

// Who made the points: the winners of each player and the mistakes of the other one.
function Balance({ book, names }) {
  const rows = ['you', 'them'].map((who) => ({ who, ...book.players[who].mistakes.won }));
  const most = Math.max(1, ...rows.map((r) => r.points));
  return (
    <div className="grid gap-5 print:gap-2.5">
      {rows.map(({ who, points, winners, opponentMistakes, unseen }) => {
        const other = inSentence(who === 'you' ? 'them' : 'you', names);
        const parts = [
          { n: winners, text: plural(winners, 'winner'), look: who === 'you' ? 'bg-you text-background' : 'bg-them text-background' },
          { n: opponentMistakes, text: `${plural(opponentMistakes, 'mistake')} by ${other}`, look: who === 'you' ? 'bg-you/25 text-foreground' : 'bg-them/25 text-foreground' },
          { n: unseen, text: `${unseen} not seen`, look: 'bg-muted text-muted-foreground' },
        ].filter((p) => p.n);
        return (
          <div key={who}>
            <p className="mb-1.5 text-[15px] text-foreground/85 print:mb-1 print:text-xs"><span className="font-bold text-foreground">{names[who]}</span> made {plural(points, 'point')}: {parts.map((p) => p.text).join(', ')}</p>
            <div className="flex h-8 gap-0.5 print:h-5" style={{ width: `${Math.max(8, (points / most) * 100)}%` }}>
              {parts.map((p) => (
                <span key={p.text} title={p.text} className={cn('numbers flex min-w-6 items-center justify-center rounded-[4px] text-[13px] print:text-[10px]', p.look)} style={{ flexGrow: p.n, flexBasis: 0 }}>{p.n}</span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Player({ who, book, names, onPick }) {
  const m = book.players[who].mistakes;
  const self = who === 'you' && names.you === 'You';
  const free = m.gifts === 0 ? 'Always under pressure.' : m.gifts === m.mistakes ? 'None of them under pressure.' : `${m.gifts} of them without any pressure.`;
  const kinds = Object.entries(m.kinds).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  return (
    <div className="keep-together min-w-0">
      <p className="text-[15px] font-medium text-muted-foreground print:text-xs">{self ? 'Your mistakes' : `Mistakes by ${inSentence(who, names)}`}</p>
      <p className="numbers mt-1 text-[44px] leading-none text-foreground print:text-2xl">{m.mistakes}</p>
      {m.mistakes > 0 && (
        <>
          <p className="mt-2 text-[15px] leading-6 text-foreground/85 print:mt-1 print:text-[11px] print:leading-4">{kinds.map(([k, n]) => `${n} ${KIND[k]}`).join(', ')}. {free}</p>
          <ul className="mt-5 grid gap-3.5 print:mt-2 print:gap-1.5">
            {m.strokes.map((s) => (
              <li key={s.what} className="grid gap-1.5 print:flex print:items-baseline print:gap-2">
                <span className="text-[15px] font-semibold text-foreground first-letter:uppercase print:shrink-0 print:text-[11px]">{s.what}{s.n > 1 && <span className="font-medium text-muted-foreground"> · {s.n} times</span>}</span>
                <PointChips ids={s.points} book={book} onPick={onPick} />
              </li>
            ))}
          </ul>
        </>
      )}
      {m.says.length > 0 && (
        <p className="mt-5 border-l-2 border-warning pl-3 text-[15px] leading-6 text-foreground print:mt-2 print:text-[11px] print:leading-4">{m.says.map((s) => `${s.text}.`).join(' ')}</p>
      )}
    </div>
  );
}

// Who made the points and who gave them away: into the net, too long, wide.
export default function Mistakes({ book, names, onPick }) {
  if (!book?.players.you?.mistakes || !book.points.length) return null;
  return (
    <Section title="Winners and mistakes" sub="Who made the points, and who gave them away. Every score is a point: that is how it stood when it began.">
      <div className="keep-together grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_330px] print:grid-cols-[minmax(0,1fr)_170px] print:gap-x-8">
        <div className="min-w-0">
          <Balance book={book} names={names} />
          <div className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 print:mt-5 print:grid-cols-2 print:gap-x-6">
            {['you', 'them'].map((who) => <Player key={who} who={who} book={book} names={names} onPick={onPick} />)}
          </div>
        </div>
        <EndingsCourt book={book} names={names} onPick={onPick} className="mx-auto w-full max-w-[330px]" />
      </div>
    </Section>
  );
}
