import { useEffect, useMemo, useState } from 'react';
import { bookFor } from './book.js';

// The book of the match, loaded when the match is ready and again when its score was put right.
export function useBook(match, names) {
  const url = match?.artifacts?.book;
  const [raw, setRaw] = useState(null);
  useEffect(() => {
    if (!url) { setRaw(null); return undefined; }
    let gone = false;
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((d) => { if (!gone) setRaw(d); }).catch(() => {});
    return () => { gone = true; };
  }, [url]);
  const { you, them } = names;
  return useMemo(() => (raw ? bookFor(raw, match, { you, them }) : null), [raw, match.playerSide, you, them]);
}
