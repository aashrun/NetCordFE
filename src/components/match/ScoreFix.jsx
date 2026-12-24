import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import ScoreQuestion from './ScoreQuestion.jsx';
import { tellScore } from '../../lib/api.js';
import { fromAnswer, problemWith, toRequest } from '../../lib/scoring.js';

// Put the score of a match right: the same questions as before the upload.
export default function ScoreFix({ match, names, onDone, onFixed }) {
  const [said, setSaid] = useState(() => fromAnswer(match.scoring));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const send = async (e) => {
    e.preventDefault();
    const missing = problemWith(said);
    if (missing) { setError(missing); return; }
    setBusy(true);
    setError(null);
    try {
      onFixed(await tellScore(match.id, toRequest(said)));
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} className="rise max-w-2xl print:hidden">
      <p className="mb-4 text-xl font-bold text-foreground">Does the video start at 0–0?</p>
      <ScoreQuestion value={said} onChange={setSaid} names={names} />
      {error && <p className="mt-5 rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
      <div className="mt-7 flex items-center gap-3">
        <Button type="submit" size="xl" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{busy ? 'Counting again…' : 'Count again'}</Button>
        <Button type="button" size="xl" variant="ghost" disabled={busy} onClick={onDone}>Leave it</Button>
      </div>
    </form>
  );
}
