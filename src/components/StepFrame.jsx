import { ArrowLeft } from 'lucide-react';

// One question at a time: how far you are, the question, the answer.
export default function StepFrame({ step, steps, onBack, title, sub, children }) {
  return (
    <div>
      <div className="mb-8 flex h-8 items-center gap-4">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Back" className="-ml-1.5 flex h-8 items-center gap-1.5 rounded-full pr-2 text-[15px] font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-[18px] w-[18px]" /> Back
          </button>
        ) : null}
        <div className="flex gap-1.5" role="img" aria-label={`Step ${step} of ${steps}`}>
          {Array.from({ length: steps }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i + 1 === step ? 'w-9 bg-brand-ink' : i + 1 < step ? 'w-5 bg-brand-ink/60' : 'w-5 bg-foreground/15'}`} />
          ))}
        </div>
      </div>
      <div key={step} className="rise">
        <h1 className="display-title text-balance text-[34px] text-foreground sm:text-[46px]">{title}</h1>
        {sub && <p className="mt-3 max-w-xl text-[17px] leading-7 text-muted-foreground">{sub}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

// A large answer to tap.
export function Choice({ title, text, icon: Icon, selected, onClick, className = '' }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={selected}
      className={`group flex w-full items-center gap-5 rounded-2xl border-2 bg-background px-5 py-5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
        selected ? 'border-brand-ink' : 'border-border hover:border-foreground/50'} ${className}`}
    >
      {Icon && (
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors ${selected ? 'bg-brand text-brand-foreground' : 'bg-muted text-foreground group-hover:bg-brand group-hover:text-brand-foreground'}`}>
          <Icon className="h-6 w-6" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-xl font-bold text-foreground">{title}</span>
        {text && <span className="mt-0.5 block text-[15px] leading-6 text-muted-foreground">{text}</span>}
      </span>
    </button>
  );
}
