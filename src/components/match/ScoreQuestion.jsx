import { Plus, X } from 'lucide-react';
import ScoreFields from './ScoreFields.jsx';
import { cn } from '../../lib/utils.js';

const ANSWERS = [
  { zero: true, title: 'Yes, at love all', text: 'The first rally of the match is in the video.' },
  { zero: false, title: 'No, the game was already on', text: 'Tell us the score when the video starts, if you know it.' },
  { zero: null, title: 'I do not know', text: 'We work it out from who serves, and from which side.' },
];

function GamePick({ game, onChange }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[13px] font-semibold text-muted-foreground">In game</span>
      <div className="flex h-12 overflow-hidden rounded-lg border border-input" role="group" aria-label="In which game does the video start?">
        {[1, 2, 3].map((n) => (
          <button
            key={n} type="button" aria-pressed={game === n} onClick={() => onChange(n)}
            className={cn('numbers w-12 text-lg transition-colors', game === n ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

// "Does the video start at 0-0?" and, if somebody remembers, how it ended. The same form before a
// video is sent and later, to put a score right. value: lib/scoring.js
export default function ScoreQuestion({ value, onChange, names }) {
  const set = (change) => onChange({ ...value, ...change });
  const first = value.zero === false ? value.game : 1;                      // the game the first result is about
  const setResult = (i, pair) => set({ result: value.result.map((r, k) => (k === i ? pair : r)) });
  return (
    <div className="grid gap-8">
      <div className="grid gap-2.5" role="radiogroup" aria-label="Does the video start at 0–0?">
        {ANSWERS.map((a) => {
          const on = value.zero === a.zero;
          return (
            <div key={a.title} className={cn('rounded-2xl border-2 bg-background transition-colors', on ? 'border-brand-ink' : 'border-border hover:border-foreground/50')}>
              <button type="button" role="radio" aria-checked={on} onClick={() => set({ zero: a.zero })} className="flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-brand-ink' : 'border-foreground/30')}>
                  {on && <span className="pop h-3 w-3 rounded-full bg-brand-ink" />}
                </span>
                <span>
                  <span className="block text-lg font-bold text-foreground">{a.title}</span>
                  <span className="block text-[15px] leading-6 text-muted-foreground">{a.text}</span>
                </span>
              </button>
              {on && a.zero === false && (
                <div className="rise flex flex-wrap items-end gap-x-8 gap-y-4 px-5 pb-5 pl-[60px]">
                  <ScoreFields value={value.start} onChange={(start) => set({ start })} names={names} label="The score when the video starts" autoFocus />
                  <GamePick game={value.game} onChange={(game) => set({ game })} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <p className="text-lg font-bold text-foreground">Do you remember how it ended?</p>
        <p className="mt-1 max-w-xl text-[15px] leading-6 text-muted-foreground">You can leave this empty. With the result we can check every point against it.</p>
        <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-5">
          {value.result.map((r, i) => (
            <div key={i} className="flex items-end gap-1.5">
              <ScoreFields value={r} onChange={(pair) => setResult(i, pair)} names={names} label={`Result of game ${first + i}`} title={(value.result.length > 1 || first > 1) && `Game ${first + i}`} />
              {i > 0 && (
                <button type="button" aria-label="Take this game away" onClick={() => set({ result: value.result.filter((_, k) => k !== i) })} className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {first + value.result.length <= 3 && (
            <button type="button" onClick={() => set({ result: [...value.result, ['', '']] })} className="mb-1.5 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
              <Plus className="h-4 w-4" /> Another game
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
