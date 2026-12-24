import Section from './Section.jsx';
import { STROKE_MEANING } from '../../lib/words.js';

function Column({ name, shots, colour, max }) {
  return (
    <div className="keep-together">
      <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-foreground">
        <span className={`h-3 w-3 rounded-full ${colour}`} /> {name}
      </h3>
      <ul className="grid grid-cols-1 gap-3.5">
        {shots.map((s) => (
          <li key={s.name}>
            <div className="flex items-baseline justify-between gap-4 text-[15px] print:text-xs">
              <span className="min-w-0 truncate">
                <span className="inline-block font-semibold text-foreground first-letter:uppercase">{s.name}</span>
                {STROKE_MEANING[s.name] && <span className="text-muted-foreground"> · {STROKE_MEANING[s.name]}</span>}
              </span>
              <span className="numbers text-foreground">{s.count}</span>
            </div>
            <div className="mt-1.5 h-1.5"><div className={`h-full rounded-r-full ${colour}`} style={{ width: `${(s.count / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Only where the names of the shots were tested (a high camera, as on TV).
export default function FavouriteShots({ report, names }) {
  const { trusted, you, them } = report.strokes;
  if (!trusted || (!you.length && !them.length)) return null;
  const max = Math.max(...[...you, ...them].map((s) => s.count));
  return (
    <Section title="Favourite shots" sub="How often each one was played. In three professional matches 86 of 100 strokes got the same name from us as from experts.">
      <div className="grid gap-x-14 gap-y-8 md:grid-cols-2 print:grid-cols-2">
        <Column name={names.you} shots={you} colour="bg-you" max={max} />
        <Column name={names.them} shots={them} colour="bg-them" max={max} />
      </div>
    </Section>
  );
}
