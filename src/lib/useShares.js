import { useCallback, useEffect, useState } from 'react';
import { changeShare, createShare, deleteShare, listShares } from './api.js';

const LOCAL = /^(localhost|127\.|\[?::1)/;

// The links of a player. address(share): what is sent to somebody; outside: whether it opens anywhere but on this computer.
export function useShares(playerId) {
  const [state, setState] = useState({ base: null, shares: null });
  const [error, setError] = useState(null);
  useEffect(() => {
    if (playerId) listShares(playerId).then(setState).catch((e) => setError(e.message));
  }, [playerId]);
  const run = useCallback(async (job, put) => {
    setError(null);
    try {
      const result = await job();
      setState((s) => ({ ...s, shares: put(s.shares || [], result) }));
      return result;
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, []);
  return {
    ...state,
    error,
    outside: Boolean(state.base) || !LOCAL.test(window.location.hostname),
    address: (share) => `${state.base || window.location.origin}${share.path}`,
    make: (share) => run(() => createShare(playerId, share), (all, one) => [one, ...all]),
    change: (id, parts) => run(() => changeShare(playerId, id, parts), (all, one) => all.map((s) => (s.id === id ? one : s))),
    remove: (id) => run(() => deleteShare(playerId, id), (all) => all.filter((s) => s.id !== id)),
  };
}
