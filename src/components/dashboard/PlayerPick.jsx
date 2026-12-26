import { cn } from '../../lib/utils.js';
import { initials } from '../../lib/words.js';

// Whose dashboard it is, for accounts with several players.
export default function PlayerPick({ players, active, onPick }) {
  return (
    <div role="tablist" aria-label="Player" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {players.map((p) => (
        <button
          key={p.id} type="button" role="tab" aria-selected={p.id === active} onClick={() => onPick(p.id)}
          className={cn('flex h-12 shrink-0 items-center gap-2.5 rounded-full border-2 pl-1.5 pr-5 text-[16px] font-semibold transition-colors', p.id === active ? 'border-brand-ink bg-background text-foreground' : 'border-transparent bg-background/60 text-muted-foreground hover:text-foreground')}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-subtle text-[13px] font-bold text-brand-subtle-foreground">{initials(p.name)}</span>
          {p.name}
        </button>
      ))}
    </div>
  );
}
