import { Check, TrendingDown, TrendingUp } from 'lucide-react';
import { SKILL } from '../../lib/skills.js';

function List({ rows, icon: Icon, look }) {
  return (
    <ul className="grid gap-2.5">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center gap-3 text-[16px] text-foreground">
          <Icon className={`h-5 w-5 shrink-0 ${look}`} strokeWidth={2.4} />
          <span className="min-w-0"><span className="font-semibold">{r.name}</span>{r.skill && <span className="text-muted-foreground"> · {SKILL[r.skill]?.title}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

// What changed clearly with the last match, and what is good and should stay so.
export default function Changes({ progress, self }) {
  const { better, worse, strong, sure } = progress;
  if (sure.matches < 1) return null;
  const moved = better.length + worse.length > 0;
  return (
    <section className="rounded-2xl bg-background p-6 sm:p-7">
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
        {sure.matches >= 2 && (
          <>
            <div>
              <h2 className="display-title mb-4 text-[20px] text-foreground">Better than before</h2>
              {better.length ? <List rows={better.slice(0, 4)} icon={TrendingUp} look="text-success" /> : <p className="text-[15px] leading-6 text-muted-foreground">{moved ? 'Nothing clear this time.' : 'The last match was like the ones before it.'}</p>}
            </div>
            <div>
              <h2 className="display-title mb-4 text-[20px] text-foreground">Slipped a little</h2>
              {worse.length ? <List rows={worse.slice(0, 4)} icon={TrendingDown} look="text-danger" /> : <p className="text-[15px] leading-6 text-muted-foreground">Nothing. Good.</p>}
            </div>
          </>
        )}
        {strong.length > 0 && (
          <div>
            <h2 className="display-title mb-4 text-[20px] text-foreground">Keep doing this</h2>
            <List rows={strong.map(({ key, name, say }) => ({ key, name: self ? say : name }))} icon={Check} look="text-success" />
          </div>
        )}
      </div>
    </section>
  );
}
