import { Check } from 'lucide-react';

// What is good already and should stay so. What just got better is not said twice.
export default function KeepDoing({ progress, self }) {
  const rows = progress.strong.filter((r) => !progress.better.slice(0, 3).some((b) => b.key === r.key));
  if (!rows.length) return null;
  return (
    <section className="rounded-2xl bg-background p-6 sm:p-7">
      <h2 className="display-title mb-4 text-[22px] text-foreground">Keep doing this</h2>
      <ul className="grid gap-2.5">
        {rows.map((r) => <li key={r.key} className="flex items-start gap-3 text-[16px] font-semibold leading-6 text-foreground"><Check className="mt-0.5 h-5 w-5 shrink-0 text-success" strokeWidth={2.6} aria-hidden="true" />{self ? r.say : r.name}</li>)}
      </ul>
    </section>
  );
}
