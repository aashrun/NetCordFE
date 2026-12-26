import { cn } from '../../lib/utils.js';

const PARTS = {
  lost: [['net', 'into the net', 'bg-danger'], ['out', 'out', 'bg-warning'], ['winner', 'winners by the opponent', 'bg-them'], ['unseen', 'not seen', 'bg-foreground/20']],
  won: [['winner', 'own winners', 'bg-you'], ['mistake', 'mistakes by the opponent', 'bg-you/40'], ['unseen', 'not seen', 'bg-foreground/20']],
};

function Bar({ title, counts, parts, most }) {
  const shown = parts.filter(([k]) => counts[k]);
  const all = shown.reduce((s, [k]) => s + counts[k], 0);
  if (!all) return null;
  return (
    <div>
      <p className="text-[16px] text-foreground"><span className="numbers text-[20px]">{all}</span> {title}</p>
      <div className="mt-2 flex h-7 gap-0.5" style={{ width: `${Math.max(20, (100 * all) / most)}%` }} aria-hidden="true">
        {shown.map(([k, , look]) => <span key={k} className={cn('rounded-[4px]', look)} style={{ flexGrow: counts[k], flexBasis: 0 }} />)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-muted-foreground">
        {shown.map(([k, label, look]) => <span key={k} className="flex items-center gap-1.5"><span className={cn('h-2.5 w-2.5 rounded-[3px]', look)} /><span className="numbers text-foreground">{counts[k]}</span> {label}</span>)}
      </p>
    </div>
  );
}

// How the points ended, over all matches.
export default function WherePointsGo({ totals }) {
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const most = Math.max(sum(totals.won_by), sum(totals.lost_by));
  if (!most) return null;
  return (
    <section className="rounded-2xl bg-background p-6 sm:p-7">
      <h2 className="display-title mb-5 text-[22px] text-foreground">How the points ended</h2>
      <div className="grid gap-6">
        <Bar title="points won" counts={totals.won_by} parts={PARTS.won} most={most} />
        <Bar title="points lost" counts={totals.lost_by} parts={PARTS.lost} most={most} />
      </div>
    </section>
  );
}
