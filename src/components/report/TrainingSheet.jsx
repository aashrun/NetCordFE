import { Dumbbell, Users } from 'lucide-react';
import Figure from '../body/Figure.jsx';
import MissCourt from '../skills/MissCourt.jsx';

const DAYS = 14;

// The second page of the PDF for a player: the exercises, large enough to read on a wall, with a box for every day.
export default function TrainingSheet({ steps, match, book, names, skills }) {
  const rows = (steps || []).filter((s) => s.exercise);
  if (!rows.length) return null;
  return (
    <section className="hidden break-before-page print:block">
      <div className="tramline mb-4" />
      <h2 className="display-title text-[26px] text-foreground">Training card</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">{names.you !== 'You' ? `${names.you}. ` : ''}Two weeks. Tick a box on every day you did it.</p>
      <ol className="mt-5">
        {rows.map((s, i) => (
          <li key={s.key} className="keep-together grid grid-cols-[150px_minmax(0,1fr)] gap-6 border-t border-border py-5">
            <div className="relative">
              <span className="numbers absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm text-brand-foreground">{i + 1}</span>
              {s.sort === 'body' && s.proof.length > 0
                ? <Figure match={match} book={book} names={names} skills={skills} who="you" rally={s.proof[0].rally} n={s.proof[0].n} measure={s.key} height={520} className="h-[122px] overflow-hidden [&_svg]:h-full" />
                : <MissCourt book={book} proof={s.proof} className="mx-auto h-[122px]" />}
            </div>
            <div className="min-w-0">
              <h3 className="display-title text-[19px] text-foreground">{s.title}</h3>
              <p className="mt-1.5 text-[14px] font-bold text-foreground">
                <Dumbbell className="mr-2 inline h-4 w-4 align-[-2px] text-brand-ink" strokeWidth={2.4} />{s.exercise.title}: {s.exercise.much}
                {s.exercise.with === 'partner' && <span className="ml-3 whitespace-nowrap font-normal text-muted-foreground"><Users className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />with a partner</span>}
              </p>
              <p className="mt-1 text-[14px] leading-5 text-foreground/85">{s.exercise.how}</p>
              <div className="mt-3 flex gap-1.5">
                {Array.from({ length: DAYS }, (_, d) => <span key={d} className="flex h-7 w-7 items-start justify-start rounded-[5px] border border-foreground/45 pl-1 pt-0.5 text-[8px] leading-none text-muted-foreground">{d + 1}</span>)}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="border-t border-border pt-4 text-[13px] leading-5 text-foreground/85">Then film the next match. NetCord measures the same three things again and shows whether they got better.</p>
    </section>
  );
}
