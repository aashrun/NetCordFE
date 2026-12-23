import { useEffect, useState } from 'react';
import { listMatches } from './api.js';
import { isBusy } from './words.js';

// All matches of the account. Looks again often while a video is being read,
// and only now and then when nothing is going on.
export function useMatches() {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let timer;
    let gone = false;
    const look = () =>
      listMatches()
        .then((list) => {
          if (gone) return;
          setMatches(list || []);
          setError(null);
          timer = setTimeout(look, (list || []).some(isBusy) ? 3000 : 20000);
        })
        .catch((e) => {
          if (gone) return;
          setError(e.message);
          timer = setTimeout(look, 5000);
        });
    look();
    return () => { gone = true; clearTimeout(timer); };
  }, []);
  return { matches, error };
}
