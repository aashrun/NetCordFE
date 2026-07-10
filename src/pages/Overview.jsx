import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Users, Activity } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Card, CardContent } from '../components/ui/card.jsx';
import { PageHeader } from '../components/shared.jsx';
import { MatchCard } from './Matches.jsx';
import TrainingCard from '../components/TrainingCard.jsx';
import { listMatches } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';

function BigStat({ icon: Icon, label, value }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand-subtle">
          <Icon className="h-5 w-5 text-brand-subtle-foreground" />
        </div>
        <div>
          <div className="display-title text-3xl text-foreground">{value}</div>
          <div className="mono-label text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Overview() {
  const { account } = useAccount();
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    listMatches().then(setMatches).catch(() => {});
    const t = setInterval(() => listMatches().then(setMatches).catch(() => {}), 4000);
    return () => clearInterval(t);
  }, []);

  const analyzed = matches.filter((m) => m.status === 'done').length;
  const firstName = (account?.name || '').split(/\s+/)[0];

  return (
    <>
      <PageHeader
        title={`Match room${firstName ? ` — ${firstName}` : ''}`}
        sub="Upload singles matches, calibrate the court once per video, and watch the weaknesses surface."
      >
        <Button asChild>
          <Link to="/matches">Upload a match</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <BigStat icon={Clapperboard} label="Matches uploaded" value={matches.length} />
        <BigStat icon={Activity} label="Matches analyzed" value={analyzed} />
        <BigStat icon={Users} label="Players" value={account?.players?.length ?? 0} />
      </div>

      {matches.length > 0 && (
        <>
          <h2 className="display-title mb-4 mt-10 text-2xl text-foreground">Recent matches</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matches.slice(0, 6).map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        </>
      )}

      <div className="mt-10">
        <TrainingCard />
      </div>
    </>
  );
}
