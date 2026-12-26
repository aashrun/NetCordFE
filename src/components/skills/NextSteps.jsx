import { Dumbbell, Play, Users } from 'lucide-react';
import Figure from '../body/Figure.jsx';
import MissCourt from './MissCourt.jsx';
import Section from '../report/Section.jsx';

// What to do on the training ground: how, and how much.
export function Exercise({ exercise, className }) {
  if (!exercise) return null;
  return (
    <div className={`rounded-xl bg-muted px-4 py-3.5 print:bg-transparent print:p-0 ${className || ''}`}>
      <p className="flex items-center gap-2 text-[15px] font-bold text-foreground print:text-xs"><Dumbbell className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={2.4} />{exercise.title}</p>
      <p className="mt-1 text-[15px] leading-6 text-foreground/85 print:text-[11px] print:leading-4">{exercise.how}</p>
      <p className="mt-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-foreground print:text-[11px]">
        {exercise.much}{exercise.with === 'partner' && <span className="flex items-center gap-1.5 font-normal text-muted-foreground"><Users className="ml-1.5 h-3.5 w-3.5" /> with a partner</span>}
      </p>
    </div>
  );
}

// The three things that would help most, each with a picture, the strokes that show it, and an exercise.
export default function NextSteps({ steps, match, book, names, skills, see, onPick }) {
  if (!steps?.length) return null;
  const self = names.you === 'You';
  const open = (s) => (s.sort === 'body'
    ? see({ who: 'you', measure: s.key, title: s.title, say: s.say, events: s.proof })
    : s.proof.length && onPick(book.byId[s.proof[0].rally]));
  return (
    <Section title={`Work on ${steps.length === 1 ? 'this' : `these ${['', '', 'two', 'three'][steps.length]}`}`} sub={`What would help ${self ? 'you' : names.you} most. Nothing else for now.`}>
      <ol className="grid gap-5 lg:grid-cols-3 print:grid-cols-3 print:gap-4">
        {steps.map((s, i) => (
          <li key={s.key} className="keep-together flex min-w-0 flex-col overflow-hidden rounded-2xl bg-background print:rounded-none">
            <button type="button" onClick={() => open(s)} disabled={!s.proof.length} aria-label={`See it: ${s.title}`} className="group relative block w-full bg-stage text-left outline-none focus-visible:ring-2 focus-visible:ring-ring print:bg-transparent">
              {s.sort === 'body' && s.proof.length > 0
                ? <Figure match={match} book={book} names={names} skills={skills} who="you" rally={s.proof[0].rally} n={s.proof[0].n} measure={s.key} height={400} className="h-[230px] overflow-hidden [&_svg]:h-full print:h-[130px]" />
                : <MissCourt book={book} proof={s.proof} className="mx-auto h-[230px] print:h-[130px]" />}
              <span className="numbers absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-brand text-lg text-brand-foreground print:left-0 print:top-0 print:h-6 print:w-6 print:text-sm">{i + 1}</span>
              {s.proof.length > 0 && (
                <span className="absolute bottom-3 right-3 flex h-10 items-center gap-2 rounded-full bg-foreground px-4 text-[14px] font-bold text-background transition-transform group-hover:scale-105 print:hidden">
                  <Play className="h-3.5 w-3.5 fill-current" /> See it
                </span>
              )}
            </button>
            <div className="flex flex-1 flex-col p-5 print:px-0 print:py-2">
              <h3 className="display-title text-[23px] text-foreground print:text-base">{s.title}</h3>
              <p className="mb-4 mt-2 text-[16px] leading-7 text-foreground/85 print:mb-2 print:text-[11px] print:leading-4">{s.say}</p>
              <Exercise exercise={s.exercise} className="mt-auto" />
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
