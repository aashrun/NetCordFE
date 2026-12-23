import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import { Loading, PageHeader } from '../components/shared.jsx';
import { listPlayers, createPlayer } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';
import { initials, plural } from '../lib/words.js';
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
    listPlayers().then(setPlayers).catch((e) => setError(e.message));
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
      <PageHeader title="Players" sub="Open a player to see their matches and how they are getting on.">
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

      <ul className="grid gap-3 sm:grid-cols-2">
        {(players || []).map((p) => (
          <li key={p.id}>
            <Link to={`/players/${p.id}`} className="group flex items-center gap-4 rounded-2xl bg-background p-4 pr-5 outline-none hover:ring-2 hover:ring-brand-ink focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-base font-bold text-brand-subtle-foreground">{initials(p.name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold text-foreground">{p.name}</span>
                <span className="block text-[15px] text-muted-foreground">
                  {[p.matchCount ? plural(p.matchCount, 'match', 'matches') : 'No matches yet', p.handedness && `${p.handedness}-handed`].filter(Boolean).join(' · ')}
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
