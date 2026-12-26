import { Play } from 'lucide-react';
import Range from './Range.jsx';
import { TONE, grade, toldOf, toldRange, unitWords } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';

// One measure of a skill: its name, the player next to the best, the number, and the strokes that show it.
export default function MeasureRow({ row, onSee }) {
  const { tone } = grade(row.points);
  const see = row.worst?.length || row.best?.length;
  const [number, where] = toldOf(row.key, row.value, row.unit, row.digits);
  return (
    <li className="keep-together grid items-center gap-x-6 gap-y-1 border-t border-border py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(150px,230px)_104px_auto] print:grid-cols-[minmax(0,1fr)_150px_84px] print:py-2">
      <div className="min-w-0">
        <p className="flex items-center gap-2.5 text-[17px] font-bold leading-6 text-foreground print:text-sm">
          <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', TONE[tone].bg)} />{row.name}
        </p>
        <p className="pl-5 text-[14px] leading-5 text-muted-foreground print:text-[11px] print:leading-4">{row.say || row.what}</p>
      </div>
      {row.low != null ? <Range row={row} tone={tone} className="max-sm:ml-5" /> : <span className="hidden sm:block" />}
      <p className="pl-5 max-sm:pr-14 sm:pl-0 sm:text-right">
        <span className="numbers whitespace-nowrap text-xl leading-6 text-foreground print:text-base">{number}</span>
        {where && <span className="block text-[13px] leading-5 text-foreground/85 max-sm:ml-1.5 max-sm:inline print:text-[10px] print:leading-4">{where}</span>}
        {row.low != null && <span className="block text-[13px] leading-5 text-muted-foreground max-sm:ml-2 max-sm:inline print:text-[10px] print:leading-4">best {toldRange(row.key, row)}</span>}
        {unitWords(row.unit) && row.low == null && <span className="block text-[13px] text-muted-foreground">{unitWords(row.unit)}</span>}
      </p>
      <button
        type="button" disabled={!see} onClick={() => onSee(row)} aria-label={`See strokes: ${row.name}`}
        className="flex h-10 w-10 items-center justify-center justify-self-end rounded-full border border-border text-foreground transition-colors hover:border-foreground hover:bg-muted disabled:invisible max-sm:-mt-11 print:hidden"
      >
        <Play className="ml-0.5 h-4 w-4 fill-current" />
      </button>
    </li>
  );
}
