import { ArrowRight } from 'lucide-react';
import { told } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';

const HOW = {
  match: { title: 'Start and end of the match', from: 'first third', to: 'last third' },
  after: { title: 'After a long rally', from: 'other rallies', to: 'after 12 strokes or more' },
  inside: { title: 'Inside long rallies', from: 'strokes 1 to 5', to: 'from stroke 9 on' },
};

// The same player fresh and tired. A change only counts when it hardly comes about by chance.
export default function Tired({ skill }) {
  const parts = Object.entries(HOW).map(([key, how]) => ({ key, ...how, rows: skill[key] || [] })).filter((p) => p.rows.length);
  if (!parts.length) {
    return <p className="border-t border-border pt-4 text-[16px] leading-7 text-foreground/85">That takes a longer match: at least 21 rallies in one video, better a whole game to 21 or two.</p>;
  }
  return (
    <div className={cn('grid gap-x-10 gap-y-8 border-t border-border pt-5', { 2: 'lg:grid-cols-2 print:grid-cols-2', 3: 'lg:grid-cols-3 print:grid-cols-3' }[parts.length])}>
      {parts.map((p) => (
        <div key={p.key} className="keep-together">
          <h4 className="text-[17px] font-bold text-foreground">{p.title}</h4>
          <p className="text-[13px] text-muted-foreground">{p.from} → {p.to}</p>
          <ul className="mt-3 grid gap-2">
            {p.rows.map((r) => (
              <li key={r.key} className="flex items-center justify-between gap-3 text-[15px]">
                <span className="flex min-w-0 items-center gap-2 text-foreground/85"><span className={cn('h-2 w-2 shrink-0 rounded-full', r.sure ? (r.worse ? 'bg-danger' : 'bg-success') : 'bg-foreground/25')} />{r.name}</span>
                <span className={cn('numbers flex shrink-0 items-center gap-1.5 text-[15px]', r.sure ? 'text-foreground' : 'text-muted-foreground')}>
                  {told(r.fresh, r.unit)}<ArrowRight className="h-3.5 w-3.5" />{told(r.tired, r.unit)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-[13px] leading-5 text-muted-foreground col-span-full">Red: clearly worse when tired. Green: clearly better. Grey: no difference that could not be chance.</p>
    </div>
  );
}
