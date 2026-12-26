import { Check, Play } from 'lucide-react';
import Section from '../report/Section.jsx';

// What already works, so that it stays that way.
export default function Strong({ rows, names, see }) {
  if (!rows?.length) return null;
  const self = names.you === 'You';
  return (
    <Section title="Keep doing this">
      <ul className="grid gap-3 lg:grid-cols-3 print:grid-cols-3">
        {rows.map((r) => (
          <li key={r.key}>
            <button
              type="button" disabled={!r.proof?.length} onClick={() => see({ who: 'you', measure: r.key, title: r.name, say: r.say, events: r.proof })}
              className="group flex h-full w-full items-center gap-3.5 rounded-2xl bg-background p-4 text-left outline-none transition-shadow hover:ring-2 hover:ring-brand-ink focus-visible:ring-2 focus-visible:ring-ring print:p-0"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success"><Check className="h-5 w-5" strokeWidth={2.8} /></span>
              <span className="min-w-0 flex-1 text-[16px] font-semibold leading-6 text-foreground print:text-xs">{self ? r.say : r.name}</span>
              {r.proof?.length > 0 && <Play className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground print:hidden" />}
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
