import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import { Card, CardContent } from '../components/ui/card.jsx';
import { Avatar, AvatarFallback } from '../components/ui/avatar.jsx';
import { Badge } from '../components/ui/badge.jsx';
import { PageHeader } from '../components/shared.jsx';
import { listPlayers, createPlayer } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';

export default function Players() {
  const { refresh: refreshAccount } = useAccount();
  const [players, setPlayers] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [handedness, setHandedness] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    listPlayers().then(setPlayers).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async () => {
    setBusy(true);
    try {
      await createPlayer({ name, handedness: handedness || undefined });
      setName('');
      setHandedness('');
      setAdding(false);
      refresh();
      refreshAccount();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Players" sub="Your roster. Open a player to see their progress, weaknesses, and match library.">
        <Button onClick={() => setAdding(!adding)}>
          <Plus /> Add player
        </Button>
      </PageHeader>

      {adding && (
        <Card className="mb-6">
          <CardContent className="flex flex-wrap items-center gap-3 pt-6">
            <Input
              className="max-w-xs"
              placeholder="Player name"
              value={name}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            />
            <select
              value={handedness}
              onChange={(e) => setHandedness(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="">Handedness (optional)</option>
              <option value="right">Right-handed</option>
              <option value="left">Left-handed</option>
            </select>
            <Button onClick={add} disabled={busy || !name.trim()}>
              {busy ? 'Adding…' : 'Add'}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(players || []).map((p) => (
          <Link key={p.id} to={`/players/${p.id}`}>
            <Card className="transition-colors hover:border-brand">
              <CardContent className="flex items-center gap-4 pt-6">
                <Avatar className="h-11 w-11">
                  <AvatarFallback className="bg-brand-subtle font-medium text-brand-subtle-foreground">
                    {p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="display-title truncate text-xl text-foreground">{p.name}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="muted" className="mono-label">
                      {p.matchCount} match{p.matchCount === 1 ? '' : 'es'}
                    </Badge>
                    {p.handedness && (
                      <Badge variant="outline" className="mono-label">{p.handedness}-handed</Badge>
                    )}
                  </div>
                </div>
                <TrendingUp className="h-4 w-4 shrink-0 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
