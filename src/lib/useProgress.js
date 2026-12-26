import { useEffect, useState } from 'react';
import { getProgress } from './api.js';

// A player over all matches. again: when this changes, it is asked for again (a new report is ready, for example).
export function useProgress(id, again) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!id) return undefined;
    let gone = false;
    getProgress(id).then((p) => { if (!gone) { setProgress(p); setError(null); } }).catch((e) => { if (!gone) setError(e.message); });
    return () => { gone = true; };
  }, [id, again]);
  const setPlan = (plan) => setProgress((p) => ({ ...p, plan }));
  return { progress: progress?.player.id === id ? progress : null, error, setPlan };
}
