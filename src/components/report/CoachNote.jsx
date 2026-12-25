import { Loader2 } from 'lucide-react';
import Section from './Section.jsx';

// The short written note. It only repeats what the report found, in the words of a coach, and comes some seconds
// after the report. Matches from before the plain report have none.
export default function CoachNote({ match }) {
  const ai = match.aiInsights;
  const coach = ai?.version >= 4 ? ai.coach : null;
  if (match.noteComes) {
    return (
      <Section title="In short" className="print:hidden">
        <p className="flex items-center gap-3 text-base leading-7 text-muted-foreground" role="status">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> A few words about this match are being written…
        </p>
      </Section>
    );
  }
  if (!coach?.coachSummary) return null;
  const list = [...(coach.priorities || []), ...(coach.gamePlan || [])].slice(0, 5);
  return (
    <Section title="In short">
      <div className="keep-together max-w-3xl">
        <p className="text-xl leading-8 text-foreground print:text-base print:leading-6">{coach.coachSummary}</p>
        {list.length > 0 && (
          <ul className="mt-5 grid gap-2.5">
            {list.map((t) => (
              <li key={t} className="flex gap-3 text-base leading-7 text-foreground">
                <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-ink" />{t}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted-foreground">Written by a computer from the numbers in this report.</p>
      </div>
    </Section>
  );
}
