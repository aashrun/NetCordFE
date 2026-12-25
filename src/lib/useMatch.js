import { useCallback, useEffect, useState } from 'react';
import { getMatch } from './api.js';
import { isBusy } from './words.js';

// One match, asked for again and again while its video is being read or the coach's note is being written.
//   follow()        start asking again: something has started that once more
//   change(fields)  the server has answered with new parts of the match
export function useMatch(id) {
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let timer;
    let gone = false;
    const ask = () =>
      getMatch(id)
        .then((m) => {
          if (gone) return;
          setMatch(m);
          setError(null);
          if (isBusy(m) || m.noteComes) timer = setTimeout(ask, 2000);
        })
        .catch((e) => {
          if (gone) return;
          setError(e.message);
          timer = setTimeout(ask, 5000);       // the server may just be restarting
        });
    ask();
    return () => { gone = true; clearTimeout(timer); };
  }, [id, round]);

  const follow = useCallback(() => setRound((k) => k + 1), []);
  const change = useCallback((fields) => setMatch((m) => ({ ...m, ...fields })), []);
  return { match, error, setError, follow, change };
}
