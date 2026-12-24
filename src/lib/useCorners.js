import { useEffect, useState } from 'react';

// The corners of the court to begin with, when somebody puts them right by hand: the saved ones, or
// the ones we found. Never corners we do not believe ourselves.
export function useCorners(match) {
  const [corners, setCorners] = useState(null);
  const url = match?.artifacts?.cornersAuto;
  const saved = match?.court?.corners_refined || match?.court?.corners_raw;
  useEffect(() => {
    if (saved) { setCorners(saved); return; }
    if (!url) return;
    fetch(url).then((r) => r.json()).then((d) => setCorners(d?.plausible === false ? null : d?.corners || null)).catch(() => {});
  }, [url, saved]);
  return corners;
}
