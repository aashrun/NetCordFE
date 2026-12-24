import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { atScore, opensGame, scoreOf, shortEnding } from '../../lib/book.js';
import { cn } from '../../lib/utils.js';
import { plural } from '../../lib/words.js';

const LONG = 10; // strokes

const FILTERS = [
  { key: 'all', label: () => 'All', test: () => true },
  { key: 'won', label: () => 'Won', test: (p) => p.winner === 'you' },
  { key: 'lost', label: () => 'Lost', test: (p) => p.winner === 'them' },
  { key: 'mistakes', label: (n) => (n.you === 'You' ? 'Your mistakes' : 'Mistakes'), test: (p) => p.point && p.ending.mistake === 'you' },
  { key: 'winners', label: () => 'Winners', test: (p) => p.point && p.ending.kind === 'in' && p.ending.by === 'you' },
  { key: 'long', label: () => 'Long rallies', test: (p) => p.strokes.length >= LONG },
];

function Row({ point, names, active, onPick, row }) {
  const tone = { you: 'bg-you', them: 'bg-them' }[point.winner] || 'bg-foreground/25';
  return (
    <li ref={row}>
      <button
        type="button" onClick={() => onPick(point)} aria-pressed={active}
        className={cn('relative flex w-full items-start gap-3 border-b border-border/70 py-2.5 pl-4 pr-3 text-left transition-colors hover:bg-muted/60', active && 'bg-muted')}
      >
        <span className={cn('absolute inset-y-1.5 left-0 w-[3px] rounded-full', tone)} aria-hidden="true" />
        <span className="numbers w-[54px] shrink-0 text-[15px] leading-6 text-foreground" title={point.scoreSure < 0.8 ? 'Not sure about this score' : undefined}>
          {scoreOf(point.before)}
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] leading-6 text-foreground">{shortEnding(point, names)}</span>
          <span className="block text-[13px] text-muted-foreground">
            {plural(point.strokes.length, 'stroke')} · {Math.max(1, Math.round(point.sec))} s{point.ending.under ? ' · under pressure' : ''}
          </span>
        </span>
      </button>
    </li>
  );
}

// Every point of the match with the score at which it began. "What happened at 14-16?"
export default function PointList({ book, names, active, onPick, className }) {
  const [filter, setFilter] = useState('all');
  const [text, setText] = useState('');
  const row = useRef(null);
  const list = useRef(null);
  const found = useMemo(() => atScore(book, text), [book, text]);
  const filters = FILTERS.filter((f) => f.key === 'all' || book.points.some(f.test));
  const chosen = filters.find((f) => f.key === filter) || filters[0];
  const shown = found || book.points.filter(chosen.test);

  // the row of the point that is played comes into view, without moving the page
  useEffect(() => {
    const [r, l] = [row.current, list.current];
    if (r && l && (r.offsetTop < l.scrollTop || r.offsetTop + r.offsetHeight > l.scrollTop + l.clientHeight)) l.scrollTo({ top: r.offsetTop - l.clientHeight / 3, behavior: 'smooth' });
  }, [active, filter, text]);

  const search = (value) => {
    setText(value);
    const hit = atScore(book, value);
    if (hit?.length === 1) onPick(hit[0]);
  };

  return (
    <div className={cn('flex min-h-0 min-w-0 flex-col', className)}>
      <label className="relative mb-3 block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={text} onChange={(e) => search(e.target.value)} inputMode="text" placeholder="What happened at 14–16?"
          aria-label="Find the point at a score, for example 14-16"
          className="h-11 w-full rounded-full border border-input bg-background pl-10 pr-10 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground/60 focus:ring-2 focus:ring-ring"
        />
        {text && (
          <button type="button" aria-label="Show all points" onClick={() => setText('')} className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
      {!found && (
        <div className="mb-2 flex flex-wrap gap-1">
          {filters.map((f) => (
            <button
              key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={chosen === f}
              className={cn('h-8 rounded-full px-3 text-[13px] font-semibold transition-colors', chosen === f ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
            >
              {f.label(names)} <span className="tabular-nums opacity-60">{f.key === 'all' ? '' : book.points.filter(f.test).length}</span>
            </button>
          ))}
        </div>
      )}
      <ul ref={list} className="relative min-h-0 flex-1 overflow-y-auto border-t border-border/70 max-lg:max-h-[420px]">
        {shown.map((p, i) => (
          <Fragment key={p.id}>
            {opensGame(book, shown, i) && <li className={cn('border-b border-border/70 pb-2 text-[13px] font-bold text-foreground', i ? 'pt-6' : 'pt-3')}>Game {p.game}</li>}
            <Row point={p} names={names} active={p.id === active} onPick={onPick} row={p.id === active ? row : undefined} />
          </Fragment>
        ))}
        {!shown.length && (
          <li className="px-1 py-6 text-[15px] leading-6 text-muted-foreground">
            {found ? 'No point in this video began at that score. Your points come first: 14–16 means you had 14.' : 'None.'}
          </li>
        )}
      </ul>
    </div>
  );
}
