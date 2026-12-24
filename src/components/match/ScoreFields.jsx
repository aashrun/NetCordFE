import { cn } from '../../lib/utils.js';

// Two numbers with a dash between them, yours in your colour.
export default function ScoreFields({ value, onChange, names, big = false, autoFocus = false, label, title }) {
  const field = (i, name, colour) => (
    <label className="grid gap-1.5">
      <span className={cn('text-[13px] font-semibold', colour)}>{name}</span>
      <input
        type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2} placeholder="–" autoFocus={autoFocus && i === 0}
        aria-label={`${label || 'Score'}: ${name}`}
        value={value[i]}
        onChange={(e) => {
          const next = [...value];
          next[i] = e.target.value.replace(/\D/g, '');
          onChange(next);
        }}
        className={cn(
          'numbers rounded-lg border border-input bg-background text-center text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground/60 focus:ring-2 focus:ring-ring',
          big ? 'h-16 w-20 text-[32px]' : 'h-12 w-16 text-2xl'
        )}
      />
    </label>
  );
  return (
    <div className="grid gap-1" role="group" aria-label={label}>
      {title && <span className="text-[13px] font-semibold text-muted-foreground">{title}</span>}
      <div className="flex items-end gap-2.5">
        {field(0, names.you, 'text-you')}
        <span className={cn('numbers pb-3 text-muted-foreground', big ? 'pb-4 text-2xl' : 'text-xl')}>–</span>
        {field(1, names.them, 'text-them')}
      </div>
    </div>
  );
}
