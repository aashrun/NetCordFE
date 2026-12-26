import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { STROKE_OPTIONS, clock, plural } from '../../lib/words.js';
import { useAccess } from '../../lib/access.jsx';
import { correctShotStroke } from '../../lib/api.js';

// Every shot of every rally. Correcting a name here is also what the stroke
// model learns from (Lab, "Shot names").
export default function ShotByShot({ match, names }) {
  const { owner } = useAccess();
  const [shots, setShots] = useState(null);
  const [fixes, setFixes] = useState(match.strokeCorrections || {});
  const url = match.artifacts?.shots;
  useEffect(() => {
    if (url) fetch(url).then((r) => r.json()).then(setShots).catch(() => {});
  }, [url]);
  if (!shots?.rallies?.length) return <p className="text-sm text-muted-foreground">Loading …</p>;

  const side = match.playerSide || 'near';
  const seek = (sec) => {
    const v = document.querySelector('video');
    if (!v) return;
    v.currentTime = Math.max(0, sec - 0.4);
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const setStroke = (rallyId, idx, stroke) =>
    correctShotStroke(match.id, rallyId, idx, stroke).then((res) => setFixes(res.strokeCorrections || {})).catch(() => {});

  return (
    <div>
      <p className="mb-4 max-w-2xl text-sm leading-6 text-muted-foreground">
        {shots.strokeNames === 'tested'
          ? 'From cameras like this one, about 8 in 10 shots are found and about 7 in 10 names are right.'
          : 'From this camera the names are a guess and many are wrong. Choose the right one if you like: NetCord learns from it.'}{' '}
        The shuttle was visible in {Math.round((shots.shuttleCoverage || 0) * 100)}% of the pictures.
      </p>
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
        {shots.rallies.map((rally, i) => (
          <div key={rally.id}>
            <p className="mb-1.5 text-sm font-semibold text-foreground">
              Rally {i + 1} <span className="font-medium text-muted-foreground">· {clock(rally.startSec)} · {plural(rally.shots.length, 'shot')}</span>
            </p>
            <ol>
              {rally.shots.map((s) => {
                const fix = fixes[`${rally.id}:${s.idx}`];
                return (
                  <li key={s.idx} className="flex items-center gap-2.5 border-t border-border py-1.5 text-sm">
                    <button type="button" onClick={() => seek(s.timeSec)} className="w-12 text-left tabular-nums text-muted-foreground hover:text-foreground">
                      {s.timeSec.toFixed(1)} s
                    </button>
                    <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', s.player === side ? 'bg-you' : 'bg-them')} title={s.player === side ? names.you : names.them} />
                    <select
                      value={fix ?? s.stroke} disabled={!owner}
                      onChange={(e) => setStroke(rally.id, s.idx, e.target.value === s.stroke ? null : e.target.value)}
                      aria-label={`Name of shot ${s.idx + 1} in rally ${i + 1}`}
                      className={cn('min-w-0 flex-1 rounded border bg-transparent py-0.5 text-sm font-medium text-foreground', fix ? 'border-brand-ink' : 'border-transparent hover:border-border')}
                    >
                      {[...new Set([s.stroke, ...STROKE_OPTIONS])].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {fix ? 'corrected' : s.confidence === 'high' ? 'clear' : s.confidence === 'medium' ? 'likely' : 'unclear'}
                    </span>
                  </li>
                );
              })}
              {rally.shots.length === 0 && <li className="border-t border-border py-1.5 text-sm text-muted-foreground">No clear shots found.</li>}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}
