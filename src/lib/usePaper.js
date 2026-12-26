import { useEffect, useState } from 'react';

const LONGEST = 9000;         // ms: then it is printed as it is

// Printing takes two steps: first the page is put together for the paper (paper: { kind, code }), and when every picture on it is
// drawn, the browser prints. Afterwards everything is as it was.
export function usePaper() {
  const [paper, setPaper] = useState(null);
  useEffect(() => {
    if (!paper) return undefined;
    const since = Date.now();
    let timer;
    const look = () => {
      const busy = document.querySelector('[data-scroll] [aria-busy="true"]');
      if (busy && Date.now() - since < LONGEST) timer = setTimeout(look, 150);
      else window.print();
    };
    timer = setTimeout(look, 400);
    const done = () => setPaper(null);
    window.addEventListener('afterprint', done);
    return () => { clearTimeout(timer); window.removeEventListener('afterprint', done); };
  }, [paper]);
  return [paper, setPaper];
}
