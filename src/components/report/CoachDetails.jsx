import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ZoneGrid } from '../shared.jsx';
import BrainPanel from '../BrainPanel.jsx';
import { cn } from '../../lib/utils.js';
import { STROKE_OPTIONS, clock, plural } from '../../lib/words.js';
import { correctShotStroke } from '../../lib/api.js';

function Fold({ title, sub, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border last:border-b-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-4 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-foreground">{title}</span>
          {sub && <span className="block text-sm text-muted-foreground">{sub}</span>}
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="pb-6">{children}</div>}
    </div>
  );
}

function Numbers({ match, names }) {
  const side = match.playerSide || 'near';
  const you = match.stats?.players?.find((p) => p.side === side);
  const them = match.stats?.players?.find((p) => p.side !== side);
  const r = (p, key) => p?.in_rallies?.[key];
  const rows = [
    ['Distance, whole video', (p) => p?.distance_m, 'm'],
    ['Distance in rallies', (p) => r(p, 'distance_m'), 'm'],
    ['Average speed while moving', (p) => p?.avg_speed_mps, 'm/s'],
    ['Average speed in rallies', (p) => r(p, 'avg_speed_mps'), 'm/s'],
    ['Top speed', (p) => p?.top_speed_mps, 'm/s'],
    ['Metres per minute', (p) => p?.distance_m_per_min, 'm'],
    ['Share of the half court visited', (p) => p?.coverage_percent, '%'],
    ['Followed in the video', (p) => (p?.presence != null ? Math.round(p.presence * 100) : null), '%'],
  ].filter(([, get]) => get(you) != null || get(them) != null);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <table className="w-full self-start text-[15px]">
        <thead>
          <tr className="text-left text-sm text-muted-foreground">
            <th className="py-2 font-medium" />
            <th className="py-2 pr-2 text-right font-semibold">{names.you}</th>
            <th className="py-2 text-right font-semibold">{names.them}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, get, unit]) => (
            <tr key={label} className="border-t border-border">
              <td className="py-2.5 text-foreground">{label}</td>
              {[you, them].map((p, i) => (
                <td key={i} className="py-2.5 pl-3 text-right tabular-nums text-foreground">
                  {get(p) ?? '–'} <span className="text-muted-foreground">{unit}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-6">
        {[[you, names.you, 'you'], [them, names.them, 'them']].map(([p, name, colour]) => p && (
          <div key={name}>
            <p className="mb-2 text-sm font-semibold text-foreground">{name}</p>
            <ZoneGrid zones={p.in_rallies?.zones || p.zones} colour={colour} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Every shot of every rally. Correcting a name here is also what the stroke
// model learns from (Lab, "Shot names").
function Shots({ match, names }) {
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
                      value={fix ?? s.stroke}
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

function CameraNumbers({ match }) {
  const c = match.court || {};
  const q = c.quality || {};
  const cam = c.camera || {};
  const m = match.meta || {};
  const knocks = c.camera_motion?.touched?.touched;
  const rows = [
    ['Court lines matched to', q.residual_cm != null && `${q.residual_cm} cm (95% within ${q.residual_cm_95 ?? '–'} cm)`],
    ['Lines used', q.lines_seen != null && `${q.lines_seen} of ${q.lines_total}`],
    ['Court found by', c.corners_source === 'auto' ? 'NetCord' : 'the corners you marked'],
    ['Camera height', cam.height_m != null && `${cam.height_m} m`],
    ['Behind the baseline', cam.behind_baseline_m != null && `${cam.behind_baseline_m} m`],
    ['Off the centre line', cam.lateral_offset_m != null && `${cam.lateral_offset_m} m`],
    ['Side angle', cam.side_angle_deg != null && `${cam.side_angle_deg}°`],
    ['Tilt', cam.tilt_deg != null && `${cam.tilt_deg}°`],
    ['Width of view', cam.hfov_deg != null && `${cam.hfov_deg}°`],
    ['Camera moves', c.camera_motion && (c.camera_motion.moving ? 'yes, the court was followed picture by picture'
      : knocks ? `it was knocked or turned ${knocks === 1 ? 'once' : `${knocks} times`}; the lines were moved along` : 'no')],
    ['Pictures without the court', c.view?.off_view_fraction != null && `${Math.round(c.view.off_view_fraction * 100)}% (left out)`],
    ['Video', m.width && `${m.width} × ${m.height}, ${m.fps} pictures a second`],
    ...((c.report?.pixel_size || []).map((p) => [`One pixel at the ${p.spot}`, `${p.across_cm} cm across, ${p.lengthways_cm} cm deep`])),
  ].filter(([, v]) => v);
  return (
    <dl className="grid gap-x-14 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 border-t border-border py-2.5 text-[15px]">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-medium text-foreground">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function CoachDetails({ match, report, names }) {
  const a = match.artifacts || {};
  const trusted = report.strokes.trusted;
  return (
    <section className="mt-14 print:hidden">
      <div className="tramline mb-5" />
      <h2 className="display-title text-[26px] text-foreground">For coaches</h2>
      <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted-foreground">All the numbers behind the report. Nobody has to read this part.</p>
      <div className="mt-4 rounded-xl border border-border bg-background px-5">
        <Fold title="All movement numbers" sub="Distance, speed and time in each part of the court">
          <Numbers match={match} names={names} />
        </Fold>
        {a.brain && (
          <Fold
            title={trusted ? 'Habits, game plan and technique' : 'Movement compared with professionals'}
            sub={trusted ? 'What each player tends to do, with the rallies that show it' : 'Habits and game plan need the names of the shots, which this camera cannot give'}
          >
            <BrainPanel match={match} trusted={trusted} names={names} />
          </Fold>
        )}
        {a.shots && (
          <Fold title="Shot by shot" sub="See or correct every shot">
            <Shots match={match} names={names} />
          </Fold>
        )}
        {(a.heatmap || a.movementTrail) && (
          <Fold title="Pictures of the movement" sub="Where the players were, and the paths they ran">
            <div className="grid gap-6 sm:grid-cols-2">
              {a.heatmap && <img src={a.heatmap} alt="Where the players were" className="mx-auto max-h-[560px] rounded-md" />}
              {a.movementTrail && <img src={a.movementTrail} alt="The paths the players ran" className="mx-auto max-h-[560px] rounded-md" />}
            </div>
          </Fold>
        )}
        <Fold title="Camera and court" sub="How the video was measured">
          <CameraNumbers match={match} />
        </Fold>
      </div>
    </section>
  );
}
