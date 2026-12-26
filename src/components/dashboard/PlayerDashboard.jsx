import { Link } from 'react-router-dom';
import Changes from './Changes.jsx';
import SkillsCard from './SkillsCard.jsx';
import TrainingPlan from './TrainingPlan.jsx';
import Notice from '../Notice.jsx';
import { howLong, plural } from '../../lib/words.js';

const metres = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`);

// How much there is to look back on.
function Totals({ totals }) {
  const rallies = totals.ralliesWon + totals.ralliesLost;
  const facts = [
    [totals.matches, totals.matches === 1 ? 'match' : 'matches', totals.won + totals.lost > 0 ? `${totals.won} won, ${totals.lost} lost` : null],
    rallies > 0 && [`${Math.round((100 * totals.ralliesWon) / rallies)}%`, 'of the rallies won', `${totals.ralliesWon} of ${rallies}`],
    totals.strokes > 0 && [totals.strokes, 'strokes seen', totals.mistakes ? plural(totals.mistakes, 'mistake') : null],
    totals.metres > 0 && [metres(totals.metres), 'run in rallies', totals.playSec ? `in ${howLong(totals.playSec)} of play` : null],
  ].filter(Boolean);
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 rounded-2xl bg-background p-6 sm:grid-cols-4 sm:p-7">
      {facts.map(([value, label, more]) => (
        <div key={label}>
          <dd className="numbers whitespace-nowrap text-[30px] leading-none text-foreground">{value}</dd>
          <dt className="mt-2 text-[15px] text-foreground/85">{label}{more && <span className="block text-[14px] text-muted-foreground">{more}</span>}</dt>
        </div>
      ))}
    </dl>
  );
}

// Everything NetCord knows about one player: the home page, and the page of a player in an academy.
export default function PlayerDashboard({ progress, self, onPlan }) {
  const { player, totals, sure, matches } = progress;
  if (!totals.matches) return null;
  const unread = matches.filter((m) => !m.level);
  return (
    <div className="grid gap-5">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="grid min-w-0 gap-5">
          <SkillsCard progress={progress} self={self} />
          <Totals totals={totals} />
        </div>
        <TrainingPlan plan={progress.plan} player={player} onChange={onPlan} />
      </div>
      <Changes progress={progress} self={self} />
      {unread.length > 0 && (
        <Notice title={sure.matches ? 'Some matches are missing here' : 'The six skills are not measured yet'} text={`${plural(unread.length, 'match was', 'matches were')} read by an older version. Open ${unread.length === 1 ? 'it' : 'them'} and press “Work it out”: it takes some minutes, and the video stays where it is.`}>
          <span className="flex flex-wrap gap-2">{unread.slice(0, 4).map((m) => <Link key={m.id} to={`/matches/${m.id}`} className="rounded-full border border-border bg-background px-4 py-2 text-[15px] font-semibold text-foreground hover:border-foreground">{m.title}</Link>)}</span>
        </Notice>
      )}
    </div>
  );
}
