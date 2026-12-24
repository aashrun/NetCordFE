import { useState } from 'react';
import { Loader2, Undo2 } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import ScoreFields from '../match/ScoreFields.jsx';
import { correctRallyWinner, tellScore } from '../../lib/api.js';
import { scoreOf } from '../../lib/book.js';
import { cn } from '../../lib/utils.js';

const SIDE = { near: 'far', far: 'near' };

// Somebody who was there knows better: who won this point, that it was none, or what the score was.
// Every point before and after it is counted again with that.
export default function FixPoint({ match, point, names, onFixed }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [score, setScore] = useState(point.before.map(String));
  const mine = match.playerSide === 'far' ? 'far' : 'near';
  const said = match.pointCorrections?.[point.id];
  const saidScore = match.scoring?.scores?.[point.id];

  const send = async (ask) => {
    setBusy(true);
    setError(null);
    try {
      onFixed(await ask());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const winner = (value) => send(() => correctRallyWinner(match.id, point.id, value));
  const itWas = (pair) => send(() => tellScore(match.id, { scores: { ...match.scoring?.scores, [point.id]: pair } }));

  if (!match.canKeepScore) return null;
  if (!open) {
    return (
      <p className="text-[15px] text-muted-foreground">
        {said || saidScore ? 'You put this point right. ' : 'Is something wrong here? '}
        <button type="button" onClick={() => setOpen(true)} className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">{said || saidScore ? 'Change it' : 'Put it right'}</button>
      </p>
    );
  }

  const answers = [
    { value: mine, label: names.you === 'You' ? 'You won it' : `${names.you} won it` },
    { value: SIDE[mine], label: `${names.them} won it` },
    { value: 'none', label: 'It was no point' },
  ];
  const whole = score.every((v) => /^\d{1,2}$/.test(v));
  return (
    <div className="rise grid gap-4 rounded-xl border border-border bg-background p-5">
      <div className="flex flex-wrap items-center gap-2">
        {answers.map((a) => (
          <button
            key={a.value} type="button" disabled={busy} aria-pressed={said === a.value} onClick={() => winner(a.value)}
            className={cn('h-10 rounded-full border px-4 text-[15px] font-semibold transition-colors', said === a.value ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground hover:border-foreground/60')}
          >
            {a.label}
          </button>
        ))}
        {said && <button type="button" disabled={busy} onClick={() => winner(null)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-muted-foreground hover:text-foreground"><Undo2 className="h-4 w-4" /> Take it back</button>}
      </div>
      <form className="flex flex-wrap items-end gap-x-4 gap-y-3" onSubmit={(e) => { e.preventDefault(); if (whole) itWas(score.map(Number)); }}>
        <ScoreFields value={score} onChange={setScore} names={names} label="The score before this rally" />
        <Button type="submit" variant="outline" className="h-12 rounded-lg" disabled={busy || !whole || (saidScore ? scoreOf(saidScore) : '') === scoreOf(score)}>This was the score</Button>
        {saidScore && <button type="button" disabled={busy} onClick={() => itWas(null)} className="inline-flex h-12 items-center gap-1.5 px-2 text-[15px] font-semibold text-muted-foreground hover:text-foreground"><Undo2 className="h-4 w-4" /> Take it back</button>}
      </form>
      <p className="flex min-h-6 items-center gap-2 text-[15px] text-muted-foreground">
        {busy && <><Loader2 className="h-4 w-4 animate-spin" /> Counting the whole match again…</>}
        {error && <span className="text-danger" role="alert">{error}</span>}
        {!busy && !error && <button type="button" onClick={() => setOpen(false)} className="font-semibold hover:text-foreground">Close</button>}
      </p>
    </div>
  );
}
