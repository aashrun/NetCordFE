import { useEffect, useMemo, useState } from 'react';
import { skillsFor } from './skills.js';

// The six skills of a match, or null while they are loaded or when the match has none.
export function useSkills(match) {
  const url = match?.artifacts?.skills;
  const [raw, setRaw] = useState(null);
  useEffect(() => {
    if (!url) { setRaw(null); return undefined; }
    let gone = false;
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((d) => { if (!gone) setRaw(d); }).catch(() => {});
    return () => { gone = true; };
  }, [url]);
  return useMemo(() => skillsFor(raw, match), [raw, match?.playerSide]);      // eslint-disable-line react-hooks/exhaustive-deps
}
