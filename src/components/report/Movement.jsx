import Section from './Section.jsx';
import WhereTheyStood from '../court/WhereTheyStood.jsx';
import { cn } from '../../lib/utils.js';
import { howLong, plural } from '../../lib/words.js';

// Two thin bars under a number: you against the other player, on one scale.
function Versus({ you, them, unit, names }) {
  const max = Math.max(you, them, 1e-6);
  return (
    <div className="mt-3 grid gap-1.5" aria-hidden="true">
      {[['you', you], ['them', them]].map(([who, v]) => (
        <div key={who} className="flex items-center gap-2.5">
          <div className="h-1.5 min-w-0 flex-1">
            <div className={cn('h-full rounded-r-full', who === 'you' ? 'bg-you' : 'bg-them')} style={{ width: `${Math.max(2, (v / max) * 100)}%` }} />
          </div>
          <span className="flex w-[142px] shrink-0 items-baseline print:w-[138px] print:text-xs justify-between gap-2 print:gap-1.5 text-[13px] text-muted-foreground">
            <span className="truncate">{who === 'you' ? names.you : names.them}</span>
            <span className="whitespace-nowrap font-semibold text-foreground">{v} {unit}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function Fact({ label, value, unit, note, children }) {
  return (
    <div className="keep-together border-t border-border pt-4">
      <p className="text-[15px] font-medium text-muted-foreground">{label}</p>
      <p className="numbers mt-1 text-[44px] leading-none text-foreground print:text-[32px]">
        {value}
        {unit && <span className="ml-1.5 text-xl font-semibold text-muted-foreground">{unit}</span>}
      </p>
      {children}
      {note && <p className="mt-2.5 text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}

// How far, how fast and where on the court: both players next to each other.
export default function Movement({ match, report, names }) {
  const f = report.facts;
  const players = match.stats?.players || [];
  const side = match.playerSide || 'near';
  const you = players.find((p) => p.side === side);
  const them = players.find((p) => p.side !== side);
  const minutes = (sec) => {
    const m = Math.floor(sec / 60);
    return m ? { value: `${m}:${String(Math.round(sec % 60)).padStart(2, '0')}`, unit: 'min' } : { value: Math.round(sec), unit: 's' };
  };
  const play = f.playSec != null ? minutes(f.playSec) : null;
  const video = match.meta?.duration_sec;
  const { serving, receiving } = report.score;
  const onServe = serving?.of > 0 && receiving?.of > 0
    ? `${serving.won} of ${serving.of} when ${names.you === 'You' ? 'you' : names.you} served, ${receiving.won} of ${receiving.of} when ${names.them === 'Opponent' ? 'the opponent' : names.them} did`
    : null;

  return (
    <Section title="On the court" sub="How far and how fast, and where the time was spent.">
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px] print:grid-cols-[minmax(0,1fr)_230px] print:gap-x-8">
      <div className="min-w-0">
        <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2 print:grid-cols-2 print:gap-y-5">
          {report.score.known && (
            <Fact label="Rallies won" value={report.score.won} unit={`of ${report.score.won + report.score.lost}`} note={onServe}>
              <Versus you={report.score.won} them={report.score.lost} unit="" names={names} />
            </Fact>
          )}
          {f.ranM != null && (
            <Fact label={f.inRallies ? 'Metres run in rallies' : 'Metres run'} value={f.ranM} unit="m" note={f.perRallyM && f.rallies > 1 ? `${f.perRallyM} m in an average rally` : null}>
              {f.theyRanM != null && <Versus you={f.ranM} them={f.theyRanM} unit="m" names={names} />}
            </Fact>
          )}
          {f.topKmh != null && (
            <Fact label="Fastest move" value={f.topKmh} unit="km/h">
              {f.theirTopKmh != null && <Versus you={f.topKmh} them={f.theirTopKmh} unit="km/h" names={names} />}
            </Fact>
          )}
          {f.rallies > 0 && (
            <Fact
              label={f.rallies === 1 ? 'Rally' : 'Rallies'} value={f.rallies}
              note={f.rallies === 1
                ? `${plural(f.mostShots, 'shot')} in ${plural(Math.round(f.longestSec), 'second')}`
                : [f.averageShots && `${f.averageShots} shots on average`, f.longestSec && `the longest took ${plural(Math.round(f.longestSec), 'second')}`].filter(Boolean).join(', ')}
            />
          )}
          {play && (
            <Fact label="Shuttle in play" value={play.value} unit={play.unit} note={video ? `The video is ${howLong(video)} long. The rest was breaks.` : null} />
          )}
        </div>
      </div>
      <WhereTheyStood
        className="mx-auto w-full max-w-[360px] lg:-mt-4 print:max-w-none"
        you={you} them={them} zones={report.zones} theirZones={report.theirZones}
        youName={names.you} theirName={names.them} turned={side === 'far'} inRallies={f.inRallies}
      />
    </div>
    </Section>
  );
}
