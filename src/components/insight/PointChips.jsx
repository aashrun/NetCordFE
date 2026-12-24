import { useState } from 'react';
import { scoreOf } from '../../lib/book.js';
import { cn } from '../../lib/utils.js';

const TONE = { you: 'bg-you', them: 'bg-them' };

// The points something is said about, each with the score at which it began. Tap one to see it.
export default function PointChips({ ids, book, onPick, most = 10, className }) {
  const [all, setAll] = useState(false);
  const points = ids.map((id) => book.byId[id]).filter(Boolean);
  const shown = all ? points : points.slice(0, most);
  return (
    <span className={cn('flex flex-wrap gap-1.5', className)}>
      {shown.map((p) => (
        <button
          key={p.id} type="button" onClick={() => onPick(p)} title={p.ending.text}
          className="numbers inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-[13px] text-foreground transition-colors hover:border-foreground/60 print:h-5 print:px-2 print:text-[10px]"
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', TONE[p.winner] || 'bg-foreground/40')} />{scoreOf(p.before)}
        </button>
      ))}
      {points.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="h-7 rounded-full px-2 text-[13px] font-semibold text-muted-foreground hover:text-foreground print:hidden">+{points.length - shown.length}</button>
      )}
    </span>
  );
}
