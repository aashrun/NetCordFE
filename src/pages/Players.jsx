import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import Squad from '../components/dashboard/Squad.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import { Loading, PageHeader } from '../components/shared.jsx';
import { createPlayer, getBoard } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';
import { cn } from '../lib/utils.js';

export default function Players() {
  const { refresh: refreshAccount } = useAccount();
  const [players, setPlayers] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [hand, setHand] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(() => {
    getBoard().then(setPlayers).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await createPlayer({ name: name.trim(), handedness: hand || undefined });
      setName('');
      setHand('');
      setAdding(false);
      refresh();
      refreshAccount();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Players" sub="Six skills from 0 to 100. 59 to 87 is where the best of the world are.">
        {!adding && <Button size="xl" onClick={() => setAdding(true)}><Plus /> Add a player</Button>}
      </PageHeader>

      {adding && (
        <form onSubmit={add} className="rise mb-8 grid max-w-xl gap-5 rounded-2xl bg-background p-6">
          <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
            Name
            <Input value={name} autoFocus maxLength={60} onChange={(e) => setName(e.target.value)} className="h-12 text-lg" />
          </label>
          <div className="grid gap-1.5">
            <span className="text-[15px] font-semibold text-foreground">Plays with <span className="font-normal text-muted-foreground">(you can leave this open)</span></span>
            <div className="flex gap-2">
              {['left', 'right'].map((h) => (
                <button
                  key={h} type="button" aria-pressed={hand === h} onClick={() => setHand(hand === h ? '' : h)}
                  className={cn('h-11 rounded-full border-2 px-5 text-[15px] font-semibold', hand === h ? 'border-brand-ink text-foreground' : 'border-border text-muted-foreground hover:border-foreground/50')}
                >
                  {h === 'left' ? 'Left hand' : 'Right hand'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="xl" disabled={busy || !name.trim()}>{busy ? 'Adding …' : 'Add'}</Button>
            <Button type="button" variant="ghost" className="h-12 rounded-full px-5" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      )}
      {error && <p className="mb-6 text-[15px] text-danger" role="alert">{error}</p>}
      {!players && !error && <Loading />}

      {players && <Squad board={players} />}
    </>
  );
}
