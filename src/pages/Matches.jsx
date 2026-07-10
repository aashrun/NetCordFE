import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UploadCloud, UserRound } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import { Card, CardContent } from '../components/ui/card.jsx';
import { Progress } from '../components/ui/progress.jsx';
import { PageHeader, StatusBadge } from '../components/shared.jsx';
import { listMatches, uploadMatch } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';
import { cn } from '../lib/utils.js';

export function MatchCard({ match }) {
  const active = ['queued', 'processing', 'analyzing'].includes(match.status);
  return (
    <Link to={`/matches/${match.id}`}>
      <Card className="overflow-hidden transition-colors hover:border-brand">
        <div className="aspect-video bg-black/40">
          <img
            src={`/artifacts/${match.id}/thumb.jpg`}
            alt=""
            className="h-full w-full object-cover"
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        </div>
        <CardContent className="p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <StatusBadge status={match.status} pct={match.progressPct} />
            <div className="flex min-w-0 items-center gap-2">
              {match.analysisSubject === 'other' && (
                <span className="mono-label rounded bg-muted px-1.5 py-0.5 text-muted-foreground">Scout</span>
              )}
              {match.player && (
                <span className="mono-label truncate text-muted-foreground">{match.player.name}</span>
              )}
            </div>
          </div>
          <div className="display-title truncate text-xl text-foreground">{match.title}</div>
          <div className="mono-label mt-1 text-muted-foreground">
            {new Date(match.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </div>
          {active && <Progress value={match.progressPct} className="mt-3 h-1" />}
        </CardContent>
      </Card>
    </Link>
  );
}

export function UploadPanel({ onUploaded, fixedPlayerId }) {
  const { account } = useAccount();
  const players = account?.players || [];
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [playerId, setPlayerId] = useState(fixedPlayerId || players[0]?.id || '');
  const [playerSide, setPlayerSide] = useState('near');
  const [analysisSubject, setAnalysisSubject] = useState('self');
  const [focusLabel, setFocusLabel] = useState('');
  const [quickTest, setQuickTest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const pick = (f) => {
    if (!f) return;
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await uploadMatch({
        file,
        title,
        playerId,
        playerSide,
        analysisSubject,
        focusLabel: analysisSubject === 'other' ? focusLabel : '',
        quickTest,
      });
      setFile(null);
      setTitle('');
      setFocusLabel('');
      onUploaded?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-brand/40">
      <CardContent className="pt-6">
        <div className="mb-4 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="mono-label mb-2 block text-muted-foreground">Who is this for?</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { value: 'self', label: 'I am in this video', icon: UserRound },
                { value: 'other', label: 'Someone else', icon: Search },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setAnalysisSubject(item.value)}
                  className={cn(
                    'flex h-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors',
                    analysisSubject === item.value
                      ? 'border-brand bg-brand-subtle text-brand-subtle-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-surface hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mono-label mb-2 block text-muted-foreground">
              {analysisSubject === 'self' ? 'Which side are you?' : 'Focus side'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'near', label: analysisSubject === 'self' ? 'I am near' : 'Near player' },
                { value: 'far', label: analysisSubject === 'self' ? 'I am far' : 'Far player' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPlayerSide(item.value)}
                  className={cn(
                    'h-11 rounded-md border px-3 text-sm font-medium transition-colors',
                    playerSide === item.value
                      ? 'border-brand bg-brand-subtle text-brand-subtle-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-surface hover:text-foreground'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {analysisSubject === 'other' && (
          <Input
            className="mb-4 max-w-sm"
            placeholder="Focus player label"
            value={focusLabel}
            onChange={(e) => setFocusLabel(e.target.value)}
          />
        )}

        <div
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-border py-10 transition-colors',
            drag && 'border-brand bg-brand-subtle/40',
            'hover:border-brand'
          )}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pick(e.dataTransfer.files?.[0]);
          }}
        >
          <UploadCloud className="mb-3 h-8 w-8 text-brand" />
          <div className="display-title text-2xl text-foreground">
            {file ? file.name : 'Drop match video'}
          </div>
          <p className="mono-label mt-2 text-muted-foreground">
            {file
              ? `${(file.size / 1024 / 1024).toFixed(1)} MB — ready`
              : 'fixed camera behind the baseline · landscape · 1080p60'}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </div>

        {file && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <Input
                className="max-w-xs"
                placeholder="Match title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {!fixedPlayerId && players.length > 1 && (
                <select
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={playerSide}
                onChange={(e) => setPlayerSide(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="near">Player is on the near side (camera behind them)</option>
                <option value="far">Player is on the far side</option>
              </select>
              <Button onClick={submit} disabled={busy || !playerId}>
                {busy ? 'Uploading…' : 'Analyze match'}
              </Button>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={quickTest}
                onChange={(e) => setQuickTest(e.target.checked)}
                className="accent-[#c6f432]"
              />
              Quick test — first 300 frames only
            </label>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </CardContent>
    </Card>
  );
}

export default function Matches() {
  const [matches, setMatches] = useState(null);

  const refresh = useCallback(() => {
    listMatches().then(setMatches).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <>
      <PageHeader
        title="Matches"
        sub="Upload a recorded singles match. Perception runs immediately; calibrate the court once and the numbers turn into meters."
      />
      <UploadPanel onUploaded={refresh} />

      <details className="mt-4 rounded-lg border border-border bg-surface/60 px-4 py-3">
        <summary className="mono-label cursor-pointer select-none text-muted-foreground hover:text-brand">
          Recording protocol — how to film for accurate analysis
        </summary>
        <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <p><span className="font-medium text-foreground">Camera:</span> fixed on a tripod, elevated 2.5–4m, centered behind one baseline. Don't move it during the match.</p>
          <p><span className="font-medium text-foreground">Framing:</span> whole court, the net, and ~1m of margin all in frame. Landscape orientation.</p>
          <p><span className="font-medium text-foreground">Quality:</span> 1080p at <span className="text-brand">60fps</span> — phones default to 30fps; switch it. 60fps roughly doubles shuttle-tracking coverage.</p>
          <p><span className="font-medium text-foreground">After upload:</span> click the 4 outer court corners once — NetCord snaps them to the paint and reports calibration accuracy in cm.</p>
        </div>
      </details>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(matches || []).map((m) => (
          <MatchCard key={m.id} match={m} />
        ))}
      </div>
      {matches?.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          No matches yet — your first upload starts the film room.
        </p>
      )}
    </>
  );
}
