import { howLong } from '../../lib/words.js';

// The match in one sentence, and four numbers. Everything else is on the other pages of the report.
export default function SummaryHead({ match, report, names, children }) {
  const f = report.facts;
  const facts = [
    report.score.known && [`${report.score.won} of ${report.score.won + report.score.lost}`, 'rallies won'],
    f.ranM != null && [`${f.ranM} m`, f.theyRanM != null ? `run, ${names.them === 'Opponent' ? 'the opponent' : names.them} ${f.theyRanM}\u00a0m` : 'run'],
    f.mostShots > 0 && [f.mostShots, 'strokes in the longest rally'],
    f.playSec != null && [howLong(f.playSec), 'shuttle in play'],
  ].filter(Boolean);
  return (
    <div className="mt-10 print:mt-4">
      <p className="rise display-title max-w-[20ch] text-balance text-[38px] text-foreground sm:text-[54px] print:text-[32px]">{report.headline}</p>
      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-10 print:mt-4 print:flex print:gap-x-8">
        {facts.map(([value, label]) => (
          <div key={label}>
            <dd className="numbers whitespace-nowrap text-[26px] leading-none text-foreground print:text-lg">{value}</dd>
            <dt className="mt-1.5 text-[15px] text-muted-foreground print:text-[11px]">{label}</dt>
          </div>
        ))}
      </dl>
      {children}
    </div>
  );
}
