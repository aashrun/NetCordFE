import { memo, useEffect, useRef } from 'react';
import { Check, Pencil } from 'lucide-react';
import { ENDING, about, strokeName, strokePlace } from '../../lib/book.js';
import { swingOf, swingOpen } from '../../lib/strokes.js';
import { cn } from '../../lib/utils.js';

const WHY = { speed: 'no time', run: 'long way', low: 'very low' };          // why a stroke was hard to play

function facts(s) {
  return [strokePlace(s), s.speedSure && `${about(s.speed)}\u00a0km/h`].filter(Boolean).join(' · ');
}

// Forehand is not said, so there is nothing to doubt about it.
const doubt = (s) => (s.sure === 'low' && 'We are not sure about this name') || (swingOpen(s) && swingOf(s) !== 'forehand' && 'We are not sure if it was a forehand or a backhand');

const Stroke = memo(function Stroke({ stroke: s, on, onPick, onHover, onFix, row }) {
  const mine = s.by === 'you';
  return (
    <li ref={row} className="group relative">
      <button
        type="button" onClick={() => onPick(s)}
        onPointerEnter={() => onHover(s.n)} onPointerLeave={() => onHover(null)} onFocus={() => onHover(s.n)} onBlur={() => onHover(null)}
        className={cn('grid w-full grid-cols-[minmax(0,1fr)_34px_minmax(0,1fr)] items-center rounded-lg py-1.5 transition-colors hover:bg-muted', on && 'bg-muted')}
      >
        <span className={cn('min-w-0 px-2', mine ? 'text-right' : 'order-3 text-left')}>
          <span className="block text-[15px] font-semibold leading-5 text-foreground first-letter:uppercase">
            {strokeName(s)}
            {s.was ? <Check className="ml-1 inline h-3.5 w-3.5 text-brand-ink" strokeWidth={3} aria-label="Somebody has checked this one" /> : doubt(s) && <span className="font-medium text-muted-foreground" title={doubt(s)}> ?</span>}
          </span>
          <span className="block text-[13px] leading-5 text-muted-foreground">
            {facts(s)}{s.under && <span className="whitespace-nowrap text-warning"> · {WHY[s.why] || 'hard to reach'}</span>}
          </span>
        </span>
        <span className="order-2 flex justify-center">
          <span className={cn('numbers relative z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full text-[12px] text-background', mine ? 'bg-you' : 'bg-them', on && 'ring-2 ring-foreground ring-offset-2 ring-offset-muted')}>{s.n + 1}</span>
        </span>
        <span className={cn('px-2 text-[13px] tabular-nums text-muted-foreground/80', mine ? 'order-3 text-left' : 'text-right')}>
          {s.wait != null && `${s.wait.toFixed(1)} s`}
        </span>
      </button>
      {onFix && s.kind && (
        <button
          type="button" onClick={() => onFix(s)} aria-label={`Put stroke ${s.n + 1} right`} title="Was it another stroke?"
          className={cn('absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-background text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-70', mine ? 'right-1' : 'left-1', on && 'opacity-100')}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </li>
  );
});

// The strokes of one point, to and fro across the net: yours on the left, the other player's on
// the right. The time opposite a stroke is how long they had for it.
export default function ToAndFro({ point, names, active, onPick, onHover, onFix = null }) {
  const list = useRef(null);
  const row = useRef(null);
  useEffect(() => {
    const [r, l] = [row.current, list.current];
    if (r && l && l.scrollHeight > l.clientHeight) l.scrollTo({ top: r.offsetTop - l.clientHeight / 2 + r.offsetHeight / 2, behavior: 'smooth' });
  }, [active]);
  useEffect(() => { list.current?.scrollTo({ top: 0 }); }, [point.id]);

  const end = ENDING[point.ending.kind];
  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <div className="grid grid-cols-[minmax(0,1fr)_34px_minmax(0,1fr)] pb-2 text-[13px] font-semibold">
        <span className="truncate px-2 text-right text-you">{names.you}</span><span /><span className="truncate px-2 text-them">{names.them}</span>
      </div>
      <ol ref={list} className="relative min-h-0 flex-1 overflow-y-auto border-t border-border py-1.5">
        <span className="pointer-events-none absolute inset-y-0 left-1/2 top-3 w-px bg-border" style={{ height: `${52 * point.strokes.length}px` }} aria-hidden="true" />
        {point.strokes.map((s) => <Stroke key={s.n} stroke={s} on={s.n === active} onPick={onPick} onHover={onHover} onFix={onFix} row={s.n === active ? row : undefined} />)}
        {end && point.point && point.ending.kind !== 'unseen' && (
          <li className="flex justify-center pt-2">
            <span className={cn('relative z-10 rounded-full px-3.5 py-1 text-[13px] font-bold', point.ending.mistake ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success')}>{end.label}</span>
          </li>
        )}
      </ol>
    </div>
  );
}
