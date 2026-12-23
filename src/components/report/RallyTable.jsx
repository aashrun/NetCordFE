import Section from './Section.jsx';
import { clock } from '../../lib/words.js';

// Every rally in one small table. Only on paper: on the screen the same rallies
// are next to the video.
export default function RallyTable({ report, names }) {
  if (!report.rallies.length) return null;
  const decided = report.rallies.some((r) => r.winner);
  return (
    <Section title="Every rally" sub="The time is the place in the video." className="hidden print:block">
      <div className={`columns-3 gap-8 text-[11px] leading-none text-foreground ${report.rallies.length <= 60 ? 'keep-together' : ''}`}>
        {report.rallies.map((r) => (
          <div key={r.id} className="keep-together flex items-center gap-2 border-t border-border py-[5px]">
            <span className="numbers w-6">{r.number}</span>
            <span className="w-9 tabular-nums text-muted-foreground">{clock(r.startSec)}</span>
            <span className="w-8 tabular-nums">{Math.max(1, Math.round(r.seconds))} s</span>
            <span className="flex-1 tabular-nums">{r.shots} {r.shots === 1 ? 'shot' : 'shots'}</span>
            {decided && (
              <span className="flex items-center gap-1 font-semibold">
                {r.winner && <span className={`h-2 w-2 rounded-full ${r.winner === 'you' ? 'bg-you' : 'bg-them'}`} />}
                {r.winner ? names[`${r.winner}Short`] : '–'}
              </span>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}
