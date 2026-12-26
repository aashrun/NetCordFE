import { useEffect, useRef } from 'react';
import { cn } from '../../lib/utils.js';

// The parts of a report. The bar stays on top while the page moves; on a phone all of them fit next to each other.
export default function Tabs({ tabs, active, onPick }) {
  const bar = useRef(null);
  useEffect(() => { bar.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [active]);
  return (
    <div ref={bar} role="tablist" aria-label="Parts of the report" className="sticky top-0 z-20 -mx-5 flex gap-1 overflow-x-auto border-b border-border bg-surface px-5 [scrollbar-width:none] max-sm:justify-between sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 print:hidden">
      {tabs.map((t) => (
        <button
          key={t.key} type="button" role="tab" aria-selected={active === t.key} onClick={() => onPick(t.key)}
          className={cn(
            'relative flex h-14 shrink-0 items-center gap-2.5 px-4 text-[16px] font-bold transition-colors first:pl-0 max-sm:px-0 max-sm:text-[15px]',
            active === t.key ? 'text-foreground after:absolute after:inset-x-4 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand-ink first:after:left-0 max-sm:after:inset-x-0' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <t.icon className="h-[18px] w-[18px] max-sm:hidden" strokeWidth={2.2} />
          {t.short ? <><span className="sm:hidden">{t.short}</span><span className="max-sm:hidden">{t.title}</span></> : t.title}
        </button>
      ))}
    </div>
  );
}
