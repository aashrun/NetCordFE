import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import Section from '../report/Section.jsx';
import ScoreFix from './ScoreFix.jsx';
import ScoreLine from './ScoreLine.jsx';
import { scoreOf } from '../../lib/book.js';
import { saidAnything } from '../../lib/scoring.js';
import { cn } from '../../lib/utils.js';

const SURE = 0.8; // the same limit as in the backend (Helpers/report/scoreLine.js)

function how(book, match) {
  const { serves, server, both = server } = book.fits; // both: who serves and from which side
  const parts = [];
  if (book.rules.sure >= SURE) parts.push(`Games to ${book.rules.to}.`);
  parts.push(saidAnything(match.scoring) ? 'With what you told us.' : 'Worked out from who serves, and from which side.');
  if (serves) parts.push(`It fits ${both === serves ? 'all' : `${both} of the`} ${serves} serves we saw.`);
  if (book.start?.sure < SURE && book.start.score.some(Boolean)) parts.push(`The video starts in the middle of a game, most likely at ${scoreOf(book.start.score)}, but other scores fit too.`);
  else {
    const open = book.games.filter((g) => g.over && g.sure < SURE).map((g) => g.game);
    if (open.length) parts.push(`We are not sure how ${open.length > 1 ? 'games' : 'game'} ${open.join(' and ')} ended.`);
  }
  return parts.join(' ');
}

function Result({ game: g, names, last, small }) {
  let how = last ? 'not finished in the video' : 'its end was not seen';
  if (g.over) how = `${g.winner === 'you' ? names.you : names.them} won`;
  const sure = g.sure >= SURE;
  return (
    <div>
      <p className="text-[15px] font-medium text-muted-foreground print:text-xs">
        Game {g.game} · {how}
      </p>
      <p className={cn('numbers leading-none text-foreground print:text-[34px]', small ? 'mt-1 text-[44px]' : 'mt-1.5 text-[58px]')}>
        <span className="text-you">{g.you}</span><span className="text-muted-foreground/60">–</span><span className="text-them">{g.them}</span>
        {!sure && <span className="ml-1 align-top text-2xl text-warning" title="Not sure">?</span>}
      </p>
      {!sure && g.others.length > 0 && <p className="mt-1.5 text-[15px] font-medium text-muted-foreground print:text-xs">or {g.others.map(scoreOf).join(', or ')}</p>}
    </div>
  );
}

// The score of the match, game by game, with the way it went.
export default function ScoreBoard({ match, book, names, active, onPick, onFixed }) {
  const [fixing, setFixing] = useState(false);
  if (!book?.games.length) return null;
  const sure = book.games.every((g) => g.sure >= SURE);
  const several = book.games.length > 1;
  const columns = 'grid gap-x-12 gap-y-3 lg:grid-cols-[250px_minmax(0,1fr)] print:grid-cols-[150px_minmax(0,1fr)] print:gap-x-6';

  return (
    <Section title="The score" sub={how(book, match)}>
      {fixing
        ? <ScoreFix match={match} names={names} onDone={() => setFixing(false)} onFixed={(m) => { setFixing(false); onFixed(m); }} />
        : (
          <ul className="grid gap-7 print:gap-3">
            {book.games.map((g, i) => (
              <li key={g.game} className={cn('keep-together', columns)}>
                <Result game={g} names={names} last={i === book.games.length - 1} small={several} />
                <ScoreLine game={g} to={book.rules.to} names={names} active={active} onPick={onPick} height={several ? 170 : 250} first={i === 0} />
              </li>
            ))}
          </ul>
        )}
      {match.canKeepScore && !fixing && (
        <Button variant={sure ? 'outline' : 'default'} className="mt-5 h-10 rounded-full px-5 print:hidden" onClick={() => setFixing(true)}>
          <Pencil /> {sure ? 'The score is wrong' : 'Tell us the score'}
        </Button>
      )}
    </Section>
  );
}
