import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { COURT_L, COURT_W, CourtLines, LINES, NetLine } from '../court/CourtLines.jsx';
import { cn } from '../../lib/utils.js';
import { READING_STEPS, howLong, isWaiting, readingState } from '../../lib/words.js';

// How long it will still take, from how fast it went while this page was open.
function useTimeLeft(percent, busy) {
  const seen = useRef([]);
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (!busy) return;
    const now = Date.now() / 1000;
    const list = seen.current;
    if (list.length && percent < list.at(-1).percent) list.length = 0;            // started again
    if (!list.length || percent !== list.at(-1).percent) list.push({ now, percent });
    if (list.length > 12) list.shift();
    const [a, b] = [list[0], list.at(-1)];
    // a few steps are needed before the speed means anything
    setLeft(list.length >= 4 && b.now - a.now > 20 ? Math.max(0, ((100 - b.percent) * (b.now - a.now)) / (b.percent - a.percent) - (now - b.now)) : null);
  }, [percent, busy]);
  return left;
}

const about = (sec) => (sec < 50 ? 'less than a minute' : `about ${howLong(Math.max(1, Math.round(sec / 60)) * 60)}`);

export default function Reading({ match }) {
  const { step, percent } = readingState(match);
  const waiting = isWaiting(match);
  const left = useTimeLeft(percent, !waiting);
  return (
    <div className="grid items-center gap-x-16 gap-y-10 md:grid-cols-[250px_minmax(0,1fr)]">
      <svg viewBox={`-0.6 -0.5 ${COURT_W + 1.2} ${COURT_L + 1}`} className="mx-auto w-full max-w-[190px] md:max-w-[250px]" aria-hidden="true">
        <CourtLines animate painted={Math.max(1, Math.round((percent / 100) * LINES.length))} opacity={0.9} width={0.07} />
        {percent > 45 && <NetLine />}
      </svg>
      <div>
        <p className="numbers text-[64px] leading-none text-foreground sm:text-[84px]">{waiting ? 'Next up' : `${percent}%`}</p>
        <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
          {waiting
            ? 'Another video is being read. Yours starts right after it.'
            : `${left != null ? `Ready in ${about(left)}. ` : ''}You can close this page. The report will be waiting for you.`}
        </p>
        <ol className="mt-8 grid gap-1">
          {READING_STEPS.map((s, i) => {
            const done = i < step;
            const now = i === step;
            return (
              <li key={s.key} className={cn('flex gap-4 rounded-lg px-3 py-2.5', now && 'bg-background')}>
                <span className={cn(
                  'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                  done && 'border-transparent bg-brand text-brand-foreground',
                  now && 'animate-pulse border-brand-ink text-brand-ink',
                  !done && !now && 'border-border text-muted-foreground'
                )}
                >
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span>
                  <span className={cn('block text-base font-semibold', done || now ? 'text-foreground' : 'text-muted-foreground')}>{s.title}</span>
                  {now && <span className="block text-[15px] leading-6 text-muted-foreground">{s.text}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
