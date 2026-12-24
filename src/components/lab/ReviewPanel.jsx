import { LoaderCircle, RotateCcw, Save, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { cn } from '../../lib/utils.js';

const DECISIONS = [
  { key: 'accurate', label: 'Accurate', icon: ThumbsUp, chosen: 'border-success bg-success-subtle text-success' },
  { key: 'needs_work', label: 'Needs work', icon: ThumbsDown, chosen: 'border-danger bg-danger-subtle text-danger' },
];

// Good enough or not: a person decides, not the numbers of the candidate. decision: from useLab()
export default function ReviewPanel({ checks, decision, canSave }) {
  const { review, say, reset, save, saving } = decision;
  const done = checks.filter((_, index) => review.checks[index]).length;
  return (
    <section className="border border-border bg-background p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="mono-label text-muted-foreground">Your accuracy decision</span>
        <span className="text-xs font-semibold text-foreground">{done}/{checks.length}</span>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        The candidate status is diagnostic only. Your decision is the authority for this workspace.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {DECISIONS.map(({ key, label, icon: Icon, chosen }) => (
          <button
            key={key}
            type="button"
            onClick={() => say({ ...review, decision: key })}
            className={cn(
              'flex min-h-16 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors',
              review.decision === key ? chosen : 'border-border bg-background text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {checks.map((check, index) => (
          <label key={check} className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-foreground">
            <input
              type="checkbox"
              checked={Boolean(review.checks[index])}
              onChange={(event) => say({ ...review, checks: { ...review.checks, [index]: event.target.checked } })}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#c6f432]"
            />
            <span>{check}</span>
          </label>
        ))}
      </div>
      <textarea
        value={review.notes}
        onChange={(event) => say({ ...review, notes: event.target.value })}
        placeholder="Accuracy, misses, edge cases, rework notes"
        className="mt-4 min-h-24 w-full resize-y rounded-md border border-input bg-surface/40 p-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <Button size="sm" onClick={save} disabled={!canSave || saving}>
          {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
          Save decision
        </Button>
      </div>
    </section>
  );
}
