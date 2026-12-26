import { Link } from 'react-router-dom';
import Changes from './Changes.jsx';
import KeepDoing from './KeepDoing.jsx';
import SkillsCard from './SkillsCard.jsx';
import TrainingPlan from './TrainingPlan.jsx';
import WherePointsGo from './WherePointsGo.jsx';
import Notice from '../Notice.jsx';
import { useAccess } from '../../lib/access.jsx';
import { howLong, plural } from '../../lib/words.js';

const metres = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`);

// How much there is to look back on.
function Totals({ totals }) {
  const rallies = totals.ralliesWon + totals.ralliesLost;
  const facts = [
    [totals.matches, totals.matches === 1 ? 'match' : 'matches', totals.won + totals.lost > 0 ? `${totals.won} won, ${totals.lost} lost` : null],
    rallies > 0 && [`${Math.round((100 * totals.ralliesWon) / rallies)}%`, 'of the rallies won', `${totals.ralliesWon} of ${rallies}`],
    totals.strokes > 0 && [totals.strokes, 'strokes', 'by both players'],
    totals.metres > 0 && [metres(totals.metres), 'run', totals.playSec ? `in ${howLong(totals.playSec)} of play` : null],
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
  const { owner, sees } = useAccess();
  const { player, totals, sure, matches, older } = progress;
  const old = owner && older > 0 && (
    <Notice title={`${plural(older, 'match', 'matches')} from an older version`} text={`Distances were measured too long back then, so ${older === 1 ? 'it is' : 'they are'} left out here. Open ${older === 1 ? 'it' : 'them'} and choose “Read it again”.`}>
      <Link to="/matches" className="rounded-full border border-border bg-background px-4 py-2 text-[15px] font-semibold text-foreground hover:border-foreground">Matches</Link>
    </Notice>
  );
  if (!totals.matches) return old || null;
  const unread = matches.filter((m) => !m.level);
  return (
    <div className="grid gap-5">
      {/* two columns on a wide screen; on a phone one column, with the plan right after the skills */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="contents min-w-0 gap-5 xl:grid">
          {sure.matches > 0 && sees('skills') && <SkillsCard progress={progress} self={self} />}
          <div className="order-3 xl:order-none"><Totals totals={totals} /></div>
          <div className="order-4 empty:hidden xl:order-none">{sees('game') && <WherePointsGo totals={totals} />}</div>
        </div>
        <div className="contents min-w-0 gap-5 xl:grid">
          <div className="order-1 empty:hidden xl:order-none"><TrainingPlan plan={progress.plan} player={player} onChange={onPlan} /></div>
          <div className="order-2 empty:hidden xl:order-none"><Changes progress={progress} /></div>
          <div className="order-5 empty:hidden xl:order-none"><KeepDoing progress={progress} self={self} /></div>
        </div>
      </div>
      {owner && unread.length > 0 && (
        <Notice title={sure.matches ? 'Some matches are missing here' : 'The six skills are not measured yet'} text={`${plural(unread.length, 'match was', 'matches were')} read by an older version. Open ${unread.length === 1 ? 'it' : 'them'} and press “Work it out”: it takes some minutes, and the video stays where it is.`}>
          <span className="flex flex-wrap gap-2">{unread.slice(0, 4).map((m) => <Link key={m.id} to={`/matches/${m.id}`} className="rounded-full border border-border bg-background px-4 py-2 text-[15px] font-semibold text-foreground hover:border-foreground">{m.title}</Link>)}</span>
        </Notice>
      )}
      {old}
    </div>
  );
}
