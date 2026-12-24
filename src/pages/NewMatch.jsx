import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Film, RefreshCw, User, UserPlus } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import StepFrame, { Choice } from '../components/StepFrame.jsx';
import VideoDrop from '../components/VideoDrop.jsx';
import FilmingGuide from '../components/FilmingGuide.jsx';
import CourtView from '../components/court/CourtView.jsx';
import ScoreQuestion from '../components/match/ScoreQuestion.jsx';
import { useAccount } from '../lib/account.jsx';
import { uploadMatch } from '../lib/api.js';
import { takeVideo } from '../lib/pendingVideo.js';
import { NOTHING_SAID, problemWith, toRequest } from '../lib/scoring.js';
import { firstName, howLong, initials } from '../lib/words.js';
import { cn } from '../lib/utils.js';

// "VID_20200216_174357" says nothing in a list of matches; a date does.
function titleFor(file) {
  const name = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  const letters = name.replace(/[^a-z]/gi, '');
  const machine = /^(vid|img|mov|pxl|dsc|dji|gopr|gh0|whatsapp video|screen ?rec|rpreplay|trim)/i.test(name) || letters.length < 4 || /[0-9a-f]{8}-[0-9a-f]{4}/i.test(name);
  if (!machine) return name.slice(0, 80);
  const written = name.match(/(20\d\d)[- .]?(0[1-9]|1[0-2])[- .]?([0-2]\d|3[01])/);        // phones put the day in the name
  const day = written ? new Date(+written[1], +written[2] - 1, +written[3]) : new Date(file.lastModified || Date.now());
  return `Match on ${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`;
}

const STEPS = 5;

const size = (bytes) => (bytes > 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);

// A picture of the video with the two players to choose from.
function PickPlayer({ url, broken, onBroken, side, onPick, onDuration }) {
  const video = useRef(null);
  const [share, setShare] = useState(0.25);
  const show = (s) => {
    setShare(s);
    const v = video.current;
    if (v && Number.isFinite(v.duration)) v.currentTime = v.duration * s;
  };
  const half = (value, place, text) => (
    <button
      type="button" onClick={() => onPick(value, broken ? null : video.current?.currentTime)} aria-pressed={side === value}
      className={cn(
        'group absolute inset-x-0 flex justify-center p-3 outline-none sm:p-4 transition-colors focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring',
        place, side === value ? 'bg-brand/25 ring-4 ring-inset ring-brand' : 'hover:bg-white/10'
      )}
    >
      <span className={cn('rounded-full px-4 py-2 text-[15px] font-bold shadow-lg transition-colors sm:text-base', side === value ? 'bg-brand text-brand-foreground' : 'bg-black/75 text-white group-hover:bg-black')}>
        {text}
      </span>
    </button>
  );
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-black">
        {broken ? (
          <CourtView from={[3.05, 18.2, 3.6]} to={[3.05, 7.2, 0]} fov={58} w={640} h={360} className="block w-full" label="The court from behind" />
        ) : (
          <video
            ref={video} src={url} muted playsInline preload="auto" className="block max-h-[62vh] w-full object-contain"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (!v.videoWidth) { onBroken(); return; }     // sound only: the browser cannot show this kind of video
              onDuration(v.duration);
              v.currentTime = v.duration * share;
            }}
            onError={onBroken}
          />
        )}
        {half('far', 'top-0 h-[47%] items-start', 'The player further away')}
        {half('near', 'bottom-0 h-[53%] items-end', 'The player closer to the camera')}
      </div>
      {!broken && (
        <button type="button" onClick={() => show((share + 0.17) % 0.95)} className="mt-3 inline-flex items-center gap-2 text-[15px] font-medium text-muted-foreground hover:text-foreground">
          <RefreshCw className="h-4 w-4" /> Show another moment
        </button>
      )}
      {broken && <p className="mt-3 text-[15px] text-muted-foreground">Your browser cannot show this video, but NetCord can read it. So here is a drawing instead: choose where the player stands at the start of the video.</p>}
    </div>
  );
}

function PlayerChip({ player, selected, onClick }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={selected}
      className={cn('flex items-center gap-3 rounded-full border-2 bg-background py-1.5 pl-1.5 pr-5 text-base font-semibold transition-colors',
        selected ? 'border-brand-ink text-foreground' : 'border-border text-foreground hover:border-foreground/50')}
    >
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold', selected ? 'bg-brand text-brand-foreground' : 'bg-muted')}>{initials(player.name)}</span>
      {player.name}
    </button>
  );
}

export default function NewMatch() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const { account } = useAccount();
  const players = account?.players || [];
  const academy = account?.type === 'academy';

  const [file, setFile] = useState(() => takeVideo());
  const [step, setStep] = useState(1);
  const [broken, setBroken] = useState(false);
  const [duration, setDuration] = useState(null);
  const [side, setSide] = useState(null);
  const [pickedAt, setPickedAt] = useState(null);               // second of the picture they were pointed at in: later the players change ends
  const [subject, setSubject] = useState(null);                 // 'self' (own player) or 'other' (somebody to study)
  const [playerId, setPlayerId] = useState(query.get('player') || (players.length === 1 ? players[0].id : null));
  const [label, setLabel] = useState('');
  const [title, setTitle] = useState('');
  const [score, setScore] = useState(NOTHING_SAID);
  const [quick, setQuick] = useState(false);
  const [sent, setSent] = useState(null);                       // share that has arrived, while sending
  const [error, setError] = useState(null);
  const sending = useRef(null);

  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  useEffect(() => { if (file) { setTitle(titleFor(file)); setBroken(false); setDuration(null); setStep(2); } }, [file]);

  // Leaving the page would stop the sending.
  useEffect(() => {
    if (sent == null) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [sent]);

  const own = players.find((p) => p.id === playerId);
  const whoReady = subject === 'other' ? label.trim() && playerId : subject === 'self' && playerId;

  const start = async () => {
    setError(null);
    setSent(0);
    const job = uploadMatch({ file, title: title.trim(), playerId, playerSide: side, pickedAt, analysisSubject: subject, focusLabel: subject === 'other' ? label.trim() : '', quickTest: quick, score: toRequest(score) }, setSent);
    sending.current = job;
    try {
      const match = await job.promise;
      navigate(`/matches/${match.id}`, { replace: true });
    } catch (e) {
      setSent(null);
      if (!e.stopped) setError(e.message);
    }
  };

  if (sent != null) {
    const pct = Math.round(sent * 100);
    return (
      <div className="mx-auto max-w-2xl py-10 sm:py-20">
        <p className="display-title text-[34px] text-foreground sm:text-[46px]">{pct < 100 ? 'Sending your video' : 'Almost there'}</p>
        <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
          {pct < 100 ? 'Please keep this page open until it has arrived. After that you can close it.' : 'The video has arrived. We are getting it ready.'}
        </p>
        <div className="mt-10 h-3 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
        <div className="mt-3 flex items-center justify-between text-[15px] text-muted-foreground">
          <span className="tabular-nums">{pct}% of {size(file.size)}</span>
          {pct < 100 && <button type="button" className="font-semibold hover:text-foreground" onClick={() => sending.current?.cancel()}>Stop</button>}
        </div>
      </div>
    );
  }

  if (step === 1 || !file) {
    return (
      <>
        <StepFrame step={1} steps={STEPS} title="Add a match" sub="Choose a video of a singles match. We find the court, follow both players and write a report you can read in a minute.">
          <VideoDrop onFile={setFile} className="max-w-3xl" />
        </StepFrame>
        <div className="tramline mb-6 mt-14" />
        <h2 className="display-title mb-6 text-[26px] text-foreground">Where to put the camera</h2>
        <FilmingGuide />
      </>
    );
  }

  if (step === 2) {
    return (
      <StepFrame step={2} steps={STEPS} onBack={() => { setFile(null); setStep(1); }} title="Which player should we follow?" sub="Tap the player the report is about. We measure the other one too.">
        <div className="max-w-4xl">
          <PickPlayer
            url={url} broken={broken} onBroken={() => setBroken(true)} onDuration={setDuration} side={side}
            onPick={(s, at) => { setSide(s); setPickedAt(at ?? null); window.setTimeout(() => setStep(3), 260); }}
          />
        </div>
      </StepFrame>
    );
  }

  if (step === 3) {
    return (
      <StepFrame
        step={3} steps={STEPS} onBack={() => setStep(2)}
        title="Who is that?" sub={`The player ${side === 'far' ? 'further away' : 'closer to the camera'} in your video.`}
      >
        <div className="grid max-w-2xl gap-3">
          {academy ? (
            <Choice icon={User} title="One of my players" text="Their report, and their progress over time" selected={subject === 'self'} onClick={() => setSubject('self')} />
          ) : (
            <Choice icon={User} title={`That is me${own ? `, ${firstName(own.name)}` : ''}`} text="Your report, and your progress over time" selected={subject === 'self'} onClick={() => { setSubject('self'); setStep(4); }} />
          )}
          {academy && subject === 'self' && (
            <div className="rise mb-2 flex flex-wrap gap-2 pl-1 pt-1">
              {players.map((p) => <PlayerChip key={p.id} player={p} selected={playerId === p.id} onClick={() => { setPlayerId(p.id); setStep(4); }} />)}
            </div>
          )}
          <Choice icon={Eye} title="Somebody we want to study" text={academy ? 'An opponent of one of your players' : 'An opponent, or a player you like to watch'} selected={subject === 'other'} onClick={() => setSubject('other')} />
          {subject === 'other' && (
            <form className="rise grid gap-4 pl-1 pt-1" onSubmit={(e) => { e.preventDefault(); if (whoReady) setStep(4); }}>
              <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
                What is their name?
                <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Rohan" className="max-w-sm" />
              </label>
              {academy && players.length > 1 && (
                <div className="grid gap-2">
                  <span className="text-[15px] font-semibold text-foreground">Who are you studying them for?</span>
                  <div className="flex flex-wrap gap-2">
                    {players.map((p) => <PlayerChip key={p.id} player={p} selected={playerId === p.id} onClick={() => setPlayerId(p.id)} />)}
                  </div>
                </div>
              )}
              <Button type="submit" size="xl" className="w-fit" disabled={!whoReady}>Continue</Button>
            </form>
          )}
          {academy && players.length === 0 && (
            <p className="text-[15px] text-muted-foreground"><UserPlus className="mr-1.5 inline h-4 w-4" />Add a player first, on the page “Players”.</p>
          )}
        </div>
      </StepFrame>
    );
  }

  const about = subject === 'other' ? label.trim() : academy ? own?.name : 'You';
  if (step === 4) {
    const wrong = problemWith(score);
    return (
      <StepFrame step={4} steps={STEPS} onBack={() => setStep(3)} title="Does the video start at 0–0?" sub="Then we can tell the score after every rally, and you can ask what happened at 14–16.">
        <form className="max-w-2xl" onSubmit={(e) => { e.preventDefault(); if (wrong) setError(wrong); else { setError(null); setStep(5); } }}>
          <ScoreQuestion value={score} onChange={(v) => { setScore(v); setError(null); }} names={{ you: about, them: 'Opponent' }} />
          {error && <p className="mt-6 rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
          <Button type="submit" size="xl" className="mt-9 px-10">Continue</Button>
        </form>
      </StepFrame>
    );
  }

  return (
    <StepFrame step={5} steps={STEPS} onBack={() => setStep(4)} title="Ready to start" sub="Give it a name you will recognise later.">
      <form className="grid max-w-2xl gap-6" onSubmit={(e) => { e.preventDefault(); start(); }}>
        <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
          Name of the match
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 text-lg font-semibold" maxLength={120} />
        </label>
        <dl className="grid gap-3 border-y border-border py-5 text-base sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <Film className="h-5 w-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate"><span className="text-foreground">{duration ? `${howLong(duration)} of video` : file.name}</span> <span className="text-muted-foreground">· {size(file.size)}</span></span>
          </div>
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate"><span className="text-foreground">{about}</span> <span className="text-muted-foreground">· {side === 'far' ? 'further away' : 'closer to the camera'}</span></span>
          </div>
        </dl>
        {error && <p className="rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
        <div>
          <Button type="submit" size="xl" className="px-10">Start reading</Button>
          <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
            Half an hour of video takes about 40 minutes to read, and longer when this computer is busy with other things. You do not have to wait here.
          </p>
        </div>
        <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[15px] text-muted-foreground">
          <input type="checkbox" checked={quick} onChange={(e) => setQuick(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-ink))]" />
          Only the first few seconds, to try it out
        </label>
      </form>
    </StepFrame>
  );
}
