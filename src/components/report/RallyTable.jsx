import Section from './Section.jsx';
import { howItEnded, opensGame, scoreOf } from '../../lib/book.js';
import { clock } from '../../lib/words.js';

const TONE = { you: 'bg-you', them: 'bg-them' };

// Every point with its score and how it ended.
function Points({ book }) {
  return (
    <div className="columns-2 gap-8 text-[10px] leading-[14px] text-foreground">
      {book.points.map((p, i) => (
        <div key={p.id} className="keep-together">
          {opensGame(book, book.points, i) && <p className={`pb-1.5 text-xs font-bold ${i ? 'pt-4' : ''}`}>Game {p.game}</p>}
          <div className="flex gap-2 border-t border-border py-[5px]">
            <span className="numbers w-9 shrink-0">{scoreOf(p.before)}</span>
            <span className={`mt-[3px] h-2 w-2 shrink-0 rounded-full ${TONE[p.winner] || 'bg-foreground/30'}`} />
            <span className="min-w-0 flex-1">{howItEnded(p)}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{p.strokes.length} str. · {clock(p.startSec)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Rallies({ rallies, names }) {
  return (
    <div className={`columns-3 gap-8 text-[11px] leading-none text-foreground ${rallies.length <= 60 ? 'keep-together' : ''}`}>
      {rallies.map((r) => (
        <div key={r.id} className="keep-together flex items-center gap-2 border-t border-border py-[5px]">
          <span className="numbers w-6">{r.number}</span>
          <span className="w-9 tabular-nums text-muted-foreground">{clock(r.startSec)}</span>
          <span className="w-8 tabular-nums">{Math.max(1, Math.round(r.seconds))} s</span>
          <span className="flex-1 tabular-nums">{r.shots} {r.shots === 1 ? 'shot' : 'shots'}</span>
          {r.winner && <span className="flex items-center gap-1 font-semibold"><span className={`h-2 w-2 rounded-full ${TONE[r.winner]}`} />{names[`${r.winner}Short`]}</span>}
        </div>
      ))}
    </div>
  );
}

// Only on paper: on the screen the same is next to the video.
export default function RallyTable({ report, book, names }) {
  if (!report.rallies.length) return null;
  return (
    <Section title={book ? 'Every point' : 'Every rally'} sub={book ? 'The score at which it began, who won it and how. Then the strokes and the place in the video.' : 'The time is the place in the video.'} className="hidden print:block">
      {book ? <Points book={book} /> : <Rallies rallies={report.rallies} names={names} />}
    </Section>
  );
}
