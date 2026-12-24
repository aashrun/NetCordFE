import { cn } from '../../lib/utils.js';
import { initials } from '../../lib/words.js';

// A player of the academy, to choose.
export default function PlayerChip({ player, selected, onClick }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={selected}
      className={cn('flex items-center gap-3 rounded-full border-2 bg-background py-1.5 pl-1.5 pr-5 text-base font-semibold transition-colors',
        selected ? 'border-brand-ink text-foreground' : 'border-border text-foreground hover:border-foreground/50')}
    >
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold', selected ? 'bg-brand text-brand-foreground' : 'bg-muted')}>{initials(player.name)}</span>
      {player.name}
    </button>
  );
}
