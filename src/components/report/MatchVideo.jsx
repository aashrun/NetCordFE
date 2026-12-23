import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Maximize, Minimize, Play, RotateCcw, X } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Switch } from '../ui/switch.jsx';
import { cn } from '../../lib/utils.js';
import { clock, plural } from '../../lib/words.js';
import { correctRallyWinner } from '../../lib/api.js';
import LiveDrawing, { COURT_FOUND } from './LiveDrawing.jsx';

const LEAD = 0.8;        // s shown before a rally starts and after it ends
const LOOK_BACK = 3.5;   // s: the end of a rally is enough to see who won it
const ON_VIDEO = { you: '#c6f432', them: '#4f9dff' };   // the same in light and dark: a video is neither

// Every rally on one line, as long as it lasted and as tall as it had shots.
function Timeline({ rallies, duration, now, current, onPick, names }) {
  const most = Math.max(1, ...rallies.map((r) => r.shots));
  const tone = { you: 'bg-you', them: 'bg-them' };
  return (
    <div className="relative h-12 overflow-hidden rounded-md bg-muted/70" aria-label="All rallies of the match">
      {rallies.map((r) => (
        <button
          key={r.id}
          type="button"
          onClick={() => onPick(r)}
          title={`Rally ${r.number}: ${r.seconds} s, ${plural(r.shots, 'shot')}${r.winner ? `, won by ${names[r.winner].toLowerCase()}` : ''}`}
          aria-label={`Play rally ${r.number}`}
          className={cn(
            'absolute bottom-0 min-w-[3px] rounded-t-sm transition-opacity hover:opacity-100',
            tone[r.winner] || 'bg-foreground/45',
            current?.id === r.id ? 'opacity-100' : 'opacity-70'
          )}
          style={{
            left: `${(r.startSec / duration) * 100}%`,
            width: `${((r.endSec - r.startSec) / duration) * 100}%`,
            height: `${28 + 64 * (r.shots / most)}%`,
          }}
        />
      ))}
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-danger" style={{ left: `${Math.min(100, (now / duration) * 100)}%` }} />
    </div>
  );
}

function WinnerButtons({ rally, names, saving, onSay }) {
  return (
    <div className="flex shrink-0 gap-1" role="group" aria-label={`Who won rally ${rally.number}?`}>
      {['you', 'them'].map((who) => {
        const on = rally.winner === who;
        return (
          <button
            key={who}
            type="button"
            disabled={saving}
            aria-pressed={on}
            onClick={(e) => { e.stopPropagation(); onSay(rally, on && rally.winnerFrom === 'person' ? null : who); }}
            title={on ? 'Tap again to undo' : `${names[who]} won this rally`}
            className={cn(
              'h-8 rounded-full border px-3 text-[13px] font-semibold transition-colors',
              on && who === 'you' && 'border-you bg-you text-background',
              on && who === 'them' && 'border-them bg-them text-background',
              !on && 'border-border text-muted-foreground hover:border-foreground/60 hover:text-foreground'
            )}
          >
            {names[`${who}Short`]}
          </button>
        );
      })}
    </div>
  );
}

function RallyRow({ rally, active, names, saving, onPlay, onSay }) {
  return (
    <li
      className={cn(
        'flex items-center gap-3 border-b border-border/70 px-3 py-2.5 last:border-b-0',
        active && 'bg-muted/70'
      )}
    >
      <button type="button" onClick={() => onPlay(rally)} className="group flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Play rally ${rally.number}`}>
        <span className={cn(
          'numbers flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[13px] transition-colors',
          active ? 'border-foreground bg-foreground text-background' : 'border-border text-foreground group-hover:border-foreground/60'
        )}
        >
          <span className="group-hover:hidden">{rally.number}</span>
          <Play className="hidden h-3.5 w-3.5 fill-current group-hover:block" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-foreground">
            {Math.max(1, Math.round(rally.seconds))} s <span className="font-medium text-muted-foreground">· {plural(rally.shots, 'shot')}</span>
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            at {clock(rally.startSec)}{rally.youRanM != null && ` · ${names.you.toLowerCase() === 'you' ? 'you' : names.you} ran ${Math.round(rally.youRanM)} m`}
          </span>
        </span>
      </button>
      <WinnerButtons rally={rally} names={names} saving={saving} onSay={onSay} />
    </li>
  );
}

const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'longest', label: 'Longest' },
  { key: 'won', label: 'Won', test: (r) => r.winner === 'you' },
  { key: 'lost', label: 'Lost', test: (r) => r.winner === 'them' },
  { key: 'open', label: 'Not decided', test: (r) => !r.winner },
];

export default function MatchVideo({ match, report, names, onReport }) {
  const video = useRef(null);
  const box = useRef(null);
  const [plain, setPlain] = useState(false);
  const [full, setFull] = useState(false);
  const [now, setNow] = useState(0);
  const [onlyRallies, setOnlyRallies] = useState(false);
  const [filter, setFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [scoring, setScoring] = useState(null);           // id of the rally we are asking about
  const [asking, setAsking] = useState(false);            // its end was shown: now the question
  const resume = useRef(null);

  const a = match.artifacts || {};
  // Matches from before live.json have the drawing burned into a second video.
  const src = a.live || plain ? a.sourceVideo || a.overlayVideo : a.overlayVideo || a.sourceVideo;
  const canDraw = a.live ? a.sourceVideo : a.overlayVideo && a.sourceVideo;
  const mine = match.playerSide === 'far' ? 'far' : 'near';
  const rallies = useMemo(() => report?.rallies || [], [report]);
  const duration = Math.max(match.meta?.duration_sec || 0, rallies.at(-1)?.endSec || 0, 1);
  const current = rallies.find((r) => now >= r.startSec - LEAD && now <= r.endSec + 0.4) || null;
  const undecided = rallies.filter((r) => !r.winner);
  const asked = scoring != null ? rallies.find((r) => r.id === scoring) : null;

  const seek = useCallback((sec, play = true) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.max(0, sec);
    setNow(Math.max(0, sec));
    if (play) v.play().catch(() => {});
  }, []);

  const playRally = (r) => {
    setScoring(null);
    seek(r.startSec - LEAD);
    video.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // Changing between two versions of the video keeps the place.
  const showDrawing = (on) => {
    const v = video.current;
    resume.current = v && !a.live ? { at: v.currentTime, playing: !v.paused } : null;
    setPlain(!on);
  };

  // The whole box goes full screen, with the drawing and the questions; the
  // browser's own button would take the bare video. (iPhones only offer that.)
  const canFill = Boolean(document.fullscreenEnabled);
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const onTime = () => {
    const v = video.current;
    if (!v) return;
    const t = v.currentTime;
    setNow(t);
    if (asked) {
      if (t >= asked.endSec + 1.1 && !asking) {
        v.pause();
        setAsking(true);
      }
      return;
    }
    if (onlyRallies && rallies.length && !v.paused && !v.seeking) {
      const inside = rallies.some((r) => t >= r.startSec - LEAD - 0.1 && t <= r.endSec + LEAD);
      if (!inside) {
        const next = rallies.find((r) => r.startSec - LEAD > t);
        if (next) v.currentTime = Math.max(0, next.startSec - LEAD);
        else v.pause();
      }
    }
  };

  const showEnd = (r) => {
    setScoring(r.id);
    setAsking(false);
    seek(Math.max(r.startSec - 0.3, r.endSec - LOOK_BACK));
  };

  const say = async (rally, who) => {
    setSaving(true);
    setError(null);
    const side = who && (who === 'you' ? mine : mine === 'far' ? 'near' : 'far');
    try {
      const res = await correctRallyWinner(match.id, rally.id, side);
      onReport(res.report);
      return res.report;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const nextToAsk = (after, list) => list.find((r) => !r.winner && r.number > after) || list.find((r) => !r.winner && r.number !== after);
  const answer = async (who) => {
    const updated = who ? await say(asked, who) : report;
    if (!updated) return;
    const next = nextToAsk(asked.number, updated.rallies);
    if (next) showEnd(next);
    else setScoring(null);
  };

  useEffect(() => {
    if (scoring == null) setAsking(false);
  }, [scoring]);

  const longest = useMemo(() => [...rallies].sort((x, y) => y.seconds - x.seconds).slice(0, 5).map((r) => r.id), [rallies]);
  const decidedCount = rallies.length - undecided.length;
  const seenCount = rallies.filter((r) => r.winnerFrom === 'serve').length;
  const filters = FILTERS.filter((f) => f.key === 'all' || (f.key === 'longest' ? rallies.length > 6 : decidedCount > 0 && rallies.some(f.test)));
  const chosen = filters.find((f) => f.key === filter) || filters[0];
  const shown = chosen.key === 'longest' ? longest.map((id) => rallies.find((r) => r.id === id)) : rallies.filter(chosen.test);

  if (!src) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] print:hidden">
      <div className="min-w-0">
        <div ref={box} className={cn('group/video relative overflow-hidden bg-black', full ? 'flex h-full w-full items-center' : 'rounded-xl')}>
          <video
            ref={video}
            src={src}
            controls={!asked}
            controlsList={canFill ? 'nofullscreen' : undefined}
            playsInline
            preload="metadata"
            poster={a.live ? undefined : a.thumb || undefined}
            className={cn('block w-full object-contain', full ? 'h-full' : 'max-h-[72vh]')}
            onTimeUpdate={onTime}
            onLoadedMetadata={() => {
              const r = resume.current;
              if (!r) return;
              resume.current = null;
              video.current.currentTime = r.at;
              if (r.playing) video.current.play().catch(() => {});
            }}
          />
          {a.live && !plain && (
            <LiveDrawing
              video={video} url={a.live}
              near={{ colour: ON_VIDEO[mine === 'near' ? 'you' : 'them'], name: mine === 'near' ? names.you : names.them }}
              far={{ colour: ON_VIDEO[mine === 'far' ? 'you' : 'them'], name: mine === 'far' ? names.you : names.them }}
            />
          )}
          {canFill && (
            <button
              type="button" aria-label={full ? 'Leave full screen' : 'Full screen'}
              onClick={() => (full ? document.exitFullscreen() : box.current.requestFullscreen())}
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white transition-opacity hover:bg-black/80 focus-visible:opacity-100 group-hover/video:opacity-100 lg:opacity-0"
            >
              {full ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          )}
          {asked && (
            <div className={cn(
              'absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/90 via-black/70 to-transparent p-4 pt-14 text-white transition-opacity sm:p-6 sm:pt-20',
              asking ? 'opacity-100' : 'opacity-90'
            )}
            >
              <div className="flex items-end justify-between gap-4">
                <p className="display-title text-xl sm:text-2xl">Who won rally {asked.number}?</p>
                <p className="text-sm font-medium text-white/70">{plural(undecided.length, 'rally', 'rallies')} left</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="xl" disabled={saving} onClick={() => answer('you')}>{names.you}</Button>
                <Button size="xl" disabled={saving} onClick={() => answer('them')} className="bg-them text-white hover:bg-them/90">{names.them}</Button>
                <button type="button" onClick={() => showEnd(asked)} className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white/85 hover:text-white">
                  <RotateCcw className="h-4 w-4" /> See it again
                </button>
                <button type="button" onClick={() => answer(null)} className="h-11 rounded-full px-3 text-sm font-semibold text-white/85 hover:text-white">Not sure</button>
                <button type="button" onClick={() => setScoring(null)} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white/85 hover:text-white">
                  <X className="h-4 w-4" /> Stop
                </button>
              </div>
            </div>
          )}
        </div>

        {rallies.length > 0 && (
          <div className="mt-3">
            <Timeline rallies={rallies} duration={duration} now={now} current={current} onPick={playRally} names={names} />
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
          {rallies.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2.5 font-medium text-foreground">
              <Switch checked={onlyRallies} onCheckedChange={setOnlyRallies} aria-label="Play only the rallies" />
              Play only the rallies
            </label>
          )}
          {canDraw && (
            <label className="flex cursor-pointer items-center gap-2.5 font-medium text-foreground">
              <Switch checked={!plain} onCheckedChange={showDrawing} aria-label="Show what NetCord sees" />
              Show what NetCord sees
            </label>
          )}
          {a.live && !plain && (
            <span className="flex items-center gap-4 text-[13px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: COURT_FOUND }} /> the court we found</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-foreground" /> the shuttle</span>
            </span>
          )}
        </div>
      </div>

      {rallies.length > 0 && (
        <div className="min-w-0">
          {undecided.length > 0 ? (
            <div className="mb-4">
              <p className="text-[15px] font-semibold text-foreground">Who won the rallies?</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {seenCount > 0
                  ? `The winner serves next. That is how we know ${seenCount} of ${rallies.length}. If one is wrong, tap the other name.`
                  : decidedCount > 0
                  ? `${decidedCount} of ${rallies.length} done. Tell us the rest and the report shows which rallies ${names.you === 'You' ? 'you win' : `${names.you} wins`}.`
                  : `The video cannot always show it. We play the end of every rally and you tap the winner. The report then shows which rallies ${names.you === 'You' ? 'you win' : `${names.you} wins`}.`}
              </p>
              <Button className="mt-3" onClick={() => showEnd(nextToAsk(asked?.number ?? 0, rallies))}>
                {seenCount > 0 ? 'Fill in the rest' : decidedCount > 0 ? 'Continue' : 'Start'} <span className="opacity-70">({plural(undecided.length, 'rally', 'rallies')})</span>
              </Button>
            </div>
          ) : (
            <div className="mb-4">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                <Check className="h-5 w-5 text-success" /> Every rally has a winner.
              </p>
              {seenCount > 0 && <p className="mt-1 text-sm leading-6 text-muted-foreground">The winner serves next: that is how we know. If one is wrong, tap the other name.</p>}
            </div>
          )}

          {filters.length > 1 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {filters.map((f) => (
                <button
                  key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={chosen.key === f.key}
                  className={cn('h-8 rounded-full px-3 text-[13px] font-semibold transition-colors',
                    chosen.key === f.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
          <ul className="max-h-[430px] overflow-y-auto rounded-xl border border-border bg-background">
            {shown.map((r) => (
              <RallyRow key={r.id} rally={r} active={current?.id === r.id} names={names} saving={saving} onPlay={playRally} onSay={say} />
            ))}
          </ul>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>
      )}
    </div>
  );
}
