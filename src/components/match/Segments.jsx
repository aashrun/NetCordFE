import { cn } from '../../lib/utils.js';

// A row of short answers of which one holds. options: [{ value, label }]
export default function Segments({ title, label, options, value, onChange }) {
  return (
    <div className="grid gap-1.5">
      {title && <span className="text-[13px] font-semibold text-muted-foreground">{title}</span>}
      <div className="flex h-12 w-fit overflow-hidden rounded-lg border border-input" role="group" aria-label={label || title}>
        {options.map((o) => (
          <button
            key={o.label} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            className={cn('min-w-12 px-3 transition-colors', typeof o.label === 'number' ? 'numbers text-lg' : 'text-[15px] font-semibold', value === o.value ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
