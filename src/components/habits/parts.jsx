// Small things that all cards about habits use.
import { Lightbulb } from 'lucide-react';
import { CardTitle } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';

export const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const sevVariant = (s) => (s === 'high' ? 'danger' : s === 'medium' ? 'warning' : 'muted');

export function SectionTitle({ icon: Icon, children, extra }) {
  return (
    <CardTitle className="flex flex-wrap items-center gap-2">
      <Icon className="h-4 w-4 text-brand" />
      <span className="display-title text-xl">{children}</span>
      {extra}
    </CardTitle>
  );
}

export function Empty({ children }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function Finding({ f }) {
  return (
    <div className="rounded-md border border-border bg-background/60 p-3">
      <div className="flex items-start gap-2">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div className="min-w-0">
          <p className="text-sm text-foreground">{f.text}</p>
          {f.evidence && <p className="mt-1 text-xs text-muted-foreground">{f.evidence}</p>}
        </div>
        {f.severity && (
          <Badge variant={sevVariant(f.severity)} className="mono-label ml-auto shrink-0">{f.severity}</Badge>
        )}
      </div>
    </div>
  );
}

export function rallyList(evidence) {
  if (!evidence?.length) return null;
  const nums = evidence.map((r) => {
    const n = Number(String(r).split('-').pop());
    return Number.isFinite(n) ? n + 1 : r;
  }).sort((a, b) => a - b);
  return `rallies ${nums.slice(0, 8).join(', ')}${nums.length > 8 ? '…' : ''}`;
}
