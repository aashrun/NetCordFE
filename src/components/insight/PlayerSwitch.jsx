import { cn } from '../../lib/utils.js';

// You or the other one: which of the two a picture is about.
export default function PlayerSwitch({ who, onChange, names, label }) {
  return (
    <div className="inline-flex rounded-full border border-border p-0.5 print:hidden" role="group" aria-label={label}>
      {['you', 'them'].map((k) => (
        <button
          key={k} type="button" aria-pressed={who === k} onClick={() => onChange(k)}
          className={cn('h-8 rounded-full px-4 text-[13px] font-semibold transition-colors', who === k ? (k === 'you' ? 'bg-you text-background' : 'bg-them text-background') : 'text-muted-foreground hover:text-foreground')}
        >
          {names[k]}
        </button>
      ))}
    </div>
  );
}
