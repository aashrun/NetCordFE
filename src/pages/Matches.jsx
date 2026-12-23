import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { Loading, PageHeader } from '../components/shared.jsx';
import { useMatches } from '../lib/useMatches.js';
import { useAccount } from '../lib/account.jsx';
import { cn } from '../lib/utils.js';

export default function Matches() {
  const { account } = useAccount();
  const { matches, error } = useMatches();
  const [player, setPlayer] = useState(null);
  const players = account?.players || [];
  useEffect(() => setPlayer(null), [account?.id]);

  const shown = (matches || []).filter((m) => !player || m.playerId === player);
  const withMatches = players.filter((p) => (matches || []).some((m) => m.playerId === p.id));

  return (
    <>
      <PageHeader title="Matches">
        <Button asChild size="xl"><Link to="/matches/new"><Plus /> Add a match</Link></Button>
      </PageHeader>
      {withMatches.length > 1 && (
        <div className="mb-7 flex flex-wrap gap-1.5">
          {[{ id: null, name: 'Everyone' }, ...withMatches].map((p) => (
            <button
              key={p.id || 'all'} type="button" onClick={() => setPlayer(p.id)} aria-pressed={player === p.id}
              className={cn('h-9 rounded-full px-4 text-[15px] font-semibold transition-colors', player === p.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      {error && !matches && <p className="text-[15px] text-danger">{error}</p>}
      {!matches && !error && <Loading />}
      <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m) => <MatchCard key={m.id} match={m} />)}
      </div>
      {matches?.length === 0 && (
        <p className="max-w-lg text-[17px] leading-7 text-muted-foreground">No matches yet. Add a video of a singles match and you get your first report.</p>
      )}
    </>
  );
}
