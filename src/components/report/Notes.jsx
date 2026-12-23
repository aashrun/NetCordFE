import { ArrowUpRight, Check, Eye } from 'lucide-react';
import Section from './Section.jsx';
import { cn } from '../../lib/utils.js';

// What stood out, and what to do about it. Only differences the camera of this
// match can really show get here (NetCordBE/Helpers/playerReport.js).
export default function Notes({ report, names }) {
  const self = names.you === 'You';
  if (!report.notes.length) {
    const { won, lost, known } = report.score;
    let more = '';
    if (!known) more = ' Tell us who won the rallies and we can look at which ones are won and lost.';
    else if (won + lost < 30) more = ` A whole match has more rallies. Then we can see which kind ${self ? 'you win and which you lose' : `${names.you} wins and loses`}.`;
    return (
      <Section title="What stood out">
        <p className="max-w-xl text-[17px] leading-7 text-foreground">
          {report.enough === false
            ? `This video is too short to say how ${self ? 'you play' : `${names.you} plays`}. Film a whole game and you find it here.`
            : `Nothing unusual. ${self ? 'You' : names.you} and the opponent moved about the same, and ${self ? 'you' : names.you} used the whole court.${more}`}
        </p>
      </Section>
    );
  }
  return (
    <Section title="What stood out" sub={report.notes.some((n) => n.work) ? 'And one thing to try for each.' : null}>
      <ol className="grid gap-x-14 gap-y-10 md:grid-cols-2 print:grid-cols-2 print:gap-x-8 print:gap-y-5">
        {report.notes.map((n) => (
          <li key={n.key} className="keep-together flex gap-4">
            <span className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
              n.tone === 'good' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'
            )}
            >
              {n.tone === 'good' ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <Eye className="h-4 w-4" strokeWidth={2.2} />}
            </span>
            <div className="min-w-0">
              <h3 className="text-xl font-bold leading-7 text-foreground print:text-base">{n.title}</h3>
              <p className="mt-1.5 text-base leading-7 text-foreground/85 print:text-sm print:leading-5">{n.text}</p>
              {n.work && (
                <p className="mt-3 flex gap-2 text-base leading-7 text-foreground print:text-sm print:leading-5">
                  <ArrowUpRight className="mt-1 h-[18px] w-[18px] shrink-0 text-brand-ink" strokeWidth={2.4} />
                  <span><span className="font-bold">Try this: </span>{n.work}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
