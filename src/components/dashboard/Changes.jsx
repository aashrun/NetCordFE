import { TrendingDown, TrendingUp } from 'lucide-react';
import { useAccess } from '../../lib/access.jsx';

function List({ rows, icon: Icon, look }) {
  return rows.map((r) => (
    <li key={r.key} className="flex items-center gap-3 text-[16px] font-semibold text-foreground">
      <Icon className={`h-5 w-5 shrink-0 ${look}`} strokeWidth={2.4} aria-hidden="true" />{r.name}
    </li>
  ));
}

// What moved clearly with the last match, compared with the ones before it.
export default function Changes({ progress }) {
  const { sees } = useAccess();
  const { better, sure } = progress;
  const worse = sees('skills') ? progress.worse : [];       // whoever does not see the numbers is told the good news only
  if (sure.matches < 2 || (!sees('skills') && !better.length)) return null;
  return (
    <section className="rounded-2xl bg-background p-6 sm:p-7">
      <h2 className="display-title mb-4 text-[22px] text-foreground">In the last match</h2>
      {!better.length && !worse.length && <p className="text-[15px] leading-6 text-muted-foreground">Like the ones before it: nothing moved clearly.</p>}
      {better.length > 0 && <><h3 className="mb-2 text-[14px] text-muted-foreground">Better than before</h3><ul className="grid gap-2"><List rows={better.slice(0, 3)} icon={TrendingUp} look="text-success" /></ul></>}
      {worse.length > 0 && <><h3 className={`mb-2 text-[14px] text-muted-foreground ${better.length ? 'mt-5' : ''}`}>Slipped a little</h3><ul className="grid gap-2"><List rows={worse.slice(0, 3)} icon={TrendingDown} look="text-warning" /></ul></>}
    </section>
  );
}
