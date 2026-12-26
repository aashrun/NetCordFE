import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Send } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import MatchCard from '../components/MatchCard.jsx';
import PlayerDashboard from '../components/dashboard/PlayerDashboard.jsx';
import ShareDialog from '../components/share/ShareDialog.jsx';
import { Loading, PageHeader } from '../components/shared.jsx';
import { useAccount } from '../lib/account.jsx';
import { getPlayer } from '../lib/api.js';
import { useProgress } from '../lib/useProgress.js';
import { playedOn, plural } from '../lib/words.js';

// One player: everything NetCord knows, and all their matches.
export default function PlayerProgress() {
  const { id } = useParams();
  const { account } = useAccount();
  const [player, setPlayer] = useState(null);
  const [failed, setFailed] = useState(null);
  const [sharing, setSharing] = useState(false);
  const { progress, error, setPlan } = useProgress(id, player?.matches.length);
  useEffect(() => { setPlayer(null); getPlayer(id).then(setPlayer).catch((e) => setFailed(e.message)); }, [id]);

  if (failed || error) return <p className="text-[15px] text-danger">{failed || error}</p>;
  if (!progress || !player || !account) return <Loading />;

  const academy = account.type === 'academy';
  const n = progress.totals.matches;
  const matches = [...player.matches].sort((a, b) => new Date(playedOn(b)) - new Date(playedOn(a)));
  return (
    <>
      {academy && (
        <Link to="/players" className="mb-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All players
        </Link>
      )}
      <PageHeader
        title={academy ? player.name : 'Your progress'}
        sub={[n ? `${plural(n, 'match', 'matches')} measured` : 'No matches measured yet', player.handedness && `${player.handedness}-handed`].filter(Boolean).join(' · ')}
      >
        <Button variant="outline" size="xl" onClick={() => setSharing(true)}><Send /> {academy ? 'Their page' : 'Share'}</Button>
        <Button asChild size="xl"><Link to={`/matches/new?player=${player.id}`}><Plus /> Add a match</Link></Button>
      </PageHeader>

      {sharing && <ShareDialog player={player} onClose={() => setSharing(false)} />}
      <PlayerDashboard progress={progress} self={!academy} onPlan={setPlan} />

      {matches.length > 0 && (
        <section>
          <div className="tramline mb-6 mt-14" />
          <h2 className="display-title mb-6 text-[26px] text-foreground">Matches</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((m) => <MatchCard key={m.id} match={{ ...m, player: { name: player.name } }} showPlayer={m.analysisSubject === 'other'} />)}
          </div>
        </section>
      )}
    </>
  );
}
