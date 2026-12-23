import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Brain, Crosshair, Gauge, RotateCcw, Target } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx';
import { Progress } from '../components/ui/progress.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs.jsx';
import { Badge } from '../components/ui/badge.jsx';
import { StatusBadge, MonoStat, ZoneGrid } from '../components/shared.jsx';
import CalibrationCanvas from '../components/CalibrationCanvas.jsx';
import BrainPanel from '../components/BrainPanel.jsx';
import { getMatch, deleteMatch, correctRallyWinner, correctShotStroke, reprocessMatch } from '../lib/api.js';

function MetaChips({ match }) {
  const m = match.meta;
  const q = match.court?.quality;
  const isScouting = match.analysisSubject === 'other';
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <StatusBadge status={match.status} pct={match.progressPct} />
      <Badge variant={isScouting ? 'muted' : 'brand'} className="mono-label">
        {isScouting ? 'Scouting' : 'Self'}
      </Badge>
      {match.player && <Badge variant="outline" className="mono-label">{match.player.name}</Badge>}
      <Badge variant="muted" className="mono-label">focus {match.playerSide || 'near'}</Badge>
      {m && (
        <>
          <Badge variant="muted" className="mono-label">{m.width}×{m.height}</Badge>
          <Badge variant="muted" className="mono-label">{m.fps} fps</Badge>
          <Badge variant="muted" className="mono-label">{Math.round(m.duration_sec)}s</Badge>
        </>
      )}
      {q?.residual_cm != null && (
        <Badge variant={q.one_sided_fit ? 'danger' : q.residual_cm <= 5 ? 'brand' : 'warning'} className="mono-label">
          calibration ±{q.residual_cm}cm
        </Badge>
      )}
      {match.court?.corners_source === 'auto' && (
        <Badge variant="brand" className="mono-label">auto-calibrated</Badge>
      )}
      {match.court?.camera?.reliable && (
        <Badge
          variant="muted"
          className="mono-label"
          title="Camera position recovered from the court lines (metres from the near baseline)"
        >
          camera {match.court.camera.height_m}m high · {match.court.camera.behind_baseline_m}m behind · tilt{' '}
          {match.court.camera.tilt_deg}°
        </Badge>
      )}
      {q?.one_sided_fit && (
        <Badge variant="danger" className="mono-label">check corner placement — recalibrate</Badge>
      )}
      {match.court?.view?.off_view_fraction > 0.05 && (
        <Badge variant="muted" className="mono-label">
          {Math.round(match.court.view.off_view_fraction * 100)}% off-court frames ignored
        </Badge>
      )}
      {match.court?.drift?.camera_moved && (
        <Badge variant="warning" className="mono-label">camera may have moved</Badge>
      )}
      {match.court?.camera_motion?.tracking && (
        <Badge variant="muted" className="mono-label" title="The camera pans or zooms; the court was tracked frame by frame and every detection mapped back to one view">
          moving camera · court tracked {Math.round((match.court.camera_motion.tracking.tracked_fraction || 0) * 100)}%
        </Badge>
      )}
      {(match.court?.camera?.warnings || []).map((w) => (
        <Badge key={w} variant="warning" className="mono-label" title="Recording protocol: tripod 2.5–4 m high, centred behind one baseline, whole court in frame">
          {w}
        </Badge>
      ))}
    </div>
  );
}

function ProcessingCard({ match, label }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="mono-label text-muted-foreground">{label}</span>
          <span className="display-title text-5xl text-brand">{match.progressPct}%</span>
        </div>
        <Progress value={match.progressPct} className="h-1.5" />
        <p className="mono-label mt-3 text-muted-foreground">
          {match.progressStage}{match.progressDetail ? ` — ${match.progressDetail}` : ''}
        </p>
      </CardContent>
    </Card>
  );
}

function coverageTone(value) {
  if (value == null) return 'muted';
  if (value < 10) return 'danger';
  if (value < 16) return 'warning';
  return 'brand';
}

function InsightReport({ match }) {
  const report = match.aiInsights;
  if (!report) return null;

  const coachSummary = report.coach?.coachSummary || report.summary;
  const priorities = Array.isArray(report.coach?.priorities) ? report.coach.priorities : [];
  const weaknesses = report.weaknesses || [];
  const players = report.players || [];
  const isSelf = report.analysisSubject !== 'other';

  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card className="border-brand/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-brand" />
            <span className="display-title text-2xl">
              {isSelf ? 'Your weakness readout' : 'Scouting readout'}
            </span>
            <Badge variant="outline" className="mono-label">{report.scope || 'singles'}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {coachSummary && <p className="text-sm leading-6 text-foreground">{coachSummary}</p>}

          {priorities.length > 0 && (
            <div className="mt-4">
              <span className="mono-label text-muted-foreground">Coach priorities</span>
              <div className="mt-2 flex flex-col gap-2">
                {priorities.slice(0, 3).map((item, index) => (
                  <div key={index} className="flex items-start gap-2 text-sm text-foreground">
                    <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {weaknesses.length > 0 && (
            <div className="mt-4">
              <span className="mono-label text-muted-foreground">Movement signals</span>
              <div className="mt-2 grid gap-2">
                {weaknesses.slice(0, 4).map((weakness) => (
                  <div key={weakness.metric} className="rounded-md border border-border bg-background/70 p-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      <Badge
                        variant={weakness.severity === 'high' ? 'danger' : weakness.severity === 'medium' ? 'warning' : 'muted'}
                        className="mono-label"
                      >
                        {weakness.severity}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-foreground">{weakness.text}</p>
                    {weakness.evidence && <p className="mt-1 text-xs text-muted-foreground">{weakness.evidence}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.coach?.caveat && (
            <p className="mt-4 text-xs text-muted-foreground">{report.coach.caveat}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-brand" />
            <span className="display-title text-2xl">Coverage</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {players.map((player) => (
            <div key={player.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{player.label}</span>
                <Badge variant={coverageTone(player.coveragePercent)} className="mono-label">
                  {player.coveragePercent ?? '—'}%
                </Badge>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${Math.min(player.coveragePercent || 0, 100)}%` }}
                />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {[
                  ['front', player.zones?.front],
                  ['mid', player.zones?.mid],
                  ['rear', player.zones?.rear],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-muted px-2 py-1">
                    <span className="mono-label block text-muted-foreground">{label}</span>
                    <span className="display-title text-lg text-foreground">{value ?? '—'}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

const PLAYER_DOT = { near: '#c6f432', far: '#ff6a48' };

const STROKE_OPTIONS = [
  'short serve', 'long serve',
  'smash', 'half smash', 'drop', 'clear',
  'net shot', 'cross net', 'block', 'lift', 'push', 'tap', 'drive', 'unclear',
];

function RallyBreakdown({ match }) {
  const [shots, setShots] = useState(null);
  const [points, setPoints] = useState(null);
  const [corrections, setCorrections] = useState(match.pointCorrections || {});
  const [strokeFixes, setStrokeFixes] = useState(match.strokeCorrections || {});
  const [saving, setSaving] = useState(null);
  const focusName = match.analysisSubject === 'other'
    ? match.focusLabel || 'Focus player'
    : match.player?.name || 'You';

  const setStroke = async (rallyId, shotIdx, stroke) => {
    try {
      const res = await correctShotStroke(match.id, rallyId, shotIdx, stroke);
      setStrokeFixes(res.strokeCorrections || {});
    } catch {
      // keep prior state on failure
    }
  };
  const url = match.artifacts?.shots;
  const pointsUrl = match.artifacts?.points;

  useEffect(() => {
    if (url) fetch(url).then((r) => r.json()).then(setShots).catch(() => {});
    if (pointsUrl) fetch(pointsUrl).then((r) => r.json()).then(setPoints).catch(() => {});
  }, [url, pointsUrl]);

  useEffect(() => {
    setCorrections(match.pointCorrections || {});
  }, [match.pointCorrections]);

  if (!url || !shots?.rallies?.length) return null;

  const seek = (sec) => {
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = sec;
      video.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const autoPoint = (rallyId) => points?.points?.find((p) => p.rallyId === rallyId);
  const effectiveWinner = (rallyId) => corrections[String(rallyId)] ?? autoPoint(rallyId)?.winner ?? null;

  const tally = { near: 0, far: 0, unknown: 0 };
  for (const rally of shots.rallies) tally[effectiveWinner(rally.id) || 'unknown'] += 1;

  const setWinner = async (rallyId, winner) => {
    const current = corrections[String(rallyId)];
    const auto = autoPoint(rallyId)?.winner ?? null;
    // Tapping the already-effective winner clears back to auto attribution.
    const next = winner === effectiveWinner(rallyId) && current !== undefined ? null : winner;
    if (next === auto && current === undefined) return;
    setSaving(rallyId);
    try {
      const res = await correctRallyWinner(match.id, rallyId, next === auto ? null : next);
      setCorrections(res.pointCorrections || {});
    } catch {
      // leave prior state on failure
    } finally {
      setSaving(null);
    }
  };

  const strokeMixRow = (side, label) => {
    const entries = Object.entries(shots.strokeSummary?.[side] || {}).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, n]) => sum + n, 0);
    const top = entries.slice(0, 3).map(([s]) => s);
    return (
      <div className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: PLAYER_DOT[side] }} />
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="mono-label text-muted-foreground">{total} shots</span>
        {top.length > 0 && (
          <span className="truncate text-sm text-muted-foreground">· mostly {top.join(', ')}</span>
        )}
      </div>
    );
  };

  return (
    <Card className="mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2">
          <span className="display-title text-2xl">Rally breakdown</span>
          <Badge variant="outline" className="mono-label">{shots.rallies.length} rallies</Badge>
          <Badge variant="outline" className="mono-label">
            shuttle tracked {Math.round((shots.shuttleCoverage || 0) * 100)}%
          </Badge>
          <Badge variant="muted" className="mono-label">{shots.method}</Badge>
          {points && (
            <Badge variant="brand" className="mono-label ml-auto">
              points near {tally.near} — {tally.far} far{tally.unknown ? ` · ${tally.unknown} unresolved` : ''}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-5 flex flex-col gap-1.5 rounded-md border border-border bg-background/40 p-3">
          {strokeMixRow('near', match.playerSide === 'near' ? focusName : 'Near player')}
          {strokeMixRow('far', match.playerSide === 'far' ? focusName : 'Far player')}
        </div>

        {shots.rallies.map((rally) => {
          const auto = autoPoint(rally.id);
          const winner = effectiveWinner(rally.id);
          const corrected = corrections[String(rally.id)] !== undefined;
          return (
          <div key={rally.id} className="mb-4 last:mb-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="mono-label text-muted-foreground">
                Rally {rally.id + 1} · {rally.startSec}s–{rally.endSec}s · {rally.shots.length} shots
              </span>
              {points && (
                <>
                  <Badge
                    variant={winner === 'near' ? 'brand' : winner === 'far' ? 'danger' : 'muted'}
                    className="mono-label"
                  >
                    {winner ? `${winner} wins` : 'winner unresolved'}
                    {auto?.reason && !corrected ? ` · ${auto.reason} · ${auto.confidence}` : ''}
                    {corrected ? ' · corrected' : ''}
                  </Badge>
                  {auto?.errorType && !corrected && (
                    <Badge variant={auto.errorType === 'unforced' ? 'danger' : 'warning'} className="mono-label">
                      {auto.errorType} error
                      {auto.inducingStroke ? ` · after ${auto.inducingStroke}` : ''}
                    </Badge>
                  )}
                  <span className="mono-label text-muted-foreground">fix:</span>
                  {['near', 'far'].map((side) => (
                    <button
                      key={side}
                      type="button"
                      disabled={saving === rally.id}
                      onClick={() => setWinner(rally.id, side)}
                      className={`mono-label rounded border px-1.5 py-0.5 transition-colors ${
                        winner === side
                          ? 'border-brand text-brand'
                          : 'border-border text-muted-foreground hover:border-brand hover:text-brand'
                      }`}
                    >
                      {side}
                    </button>
                  ))}
                </>
              )}
            </div>
            <div className="flex flex-col gap-1">
              {rally.shots.map((s) => {
                const strokeKey = `${rally.id}:${s.idx}`;
                const correctedStroke = strokeFixes[strokeKey];
                return (
                <div
                  key={s.idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => seek(s.timeSec)}
                  onKeyDown={(e) => e.key === 'Enter' && seek(s.timeSec)}
                  className="flex cursor-pointer flex-wrap items-center gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-left transition-colors hover:border-brand"
                >
                  <span className="mono-label w-14 text-muted-foreground">{s.timeSec.toFixed(1)}s</span>
                  <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: PLAYER_DOT[s.player] }} />
                  <select
                    value={correctedStroke ?? s.stroke}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setStroke(rally.id, s.idx, e.target.value === s.stroke ? null : e.target.value)}
                    className={`display-title rounded border bg-transparent px-1 text-lg text-foreground ${
                      correctedStroke ? 'border-brand' : 'border-transparent hover:border-border'
                    }`}
                    title="Relabel this stroke — corrections train the classifier"
                  >
                    {[...new Set([s.stroke, ...STROKE_OPTIONS])].map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  {correctedStroke && <Badge variant="brand" className="mono-label">relabeled</Badge>}
                  {s.direction && <Badge variant="outline" className="mono-label">{s.direction}</Badge>}
                  {s.hitSource === 'swing' && (
                    <Badge
                      variant="outline"
                      className="mono-label"
                      title="The shuttle was out of view: this contact was detected from the player's swing"
                    >
                      from swing
                    </Badge>
                  )}
                  {s.aboveNet != null && (
                    <Badge variant="muted" className="mono-label">{s.aboveNet ? 'above net' : 'below net'}</Badge>
                  )}
                  <span className="mono-label text-muted-foreground">
                    {s.zone}{s.destZone ? ` → ${s.destZone}` : ''}{s.speedProxy != null ? ` · ${s.speedProxy} m/s` : ''}
                    {s.strokeProb != null ? ` · ${Math.round(s.strokeProb * 100)}% sure` : ''}
                  </span>
                  <Badge
                    variant={s.confidence === 'high' ? 'brand' : s.confidence === 'medium' ? 'muted' : 'danger'}
                    className="mono-label ml-auto"
                  >
                    {s.confidence}
                  </Badge>
                </div>
                );
              })}
              {rally.shots.length === 0 && (
                <span className="text-sm text-muted-foreground">No confident hits detected in this rally.</span>
              )}
            </div>
          </div>
          );
        })}
        <p className="mt-3 text-xs text-muted-foreground">
          {shots.method?.includes('strokes_v2')
            ? 'Contacts come from a learned hit detector and strokes from a classifier trained on 33k labelled pro strokes; on held-out pro footage they score ~83% (contacts) and ~71% (stroke type). '
            : 'Stroke labels are rule-based from shuttle flight + player pose. '}
          Low-confidence rows usually mean the shuttle was lost mid-exchange. Relabels here become training data.
        </p>
      </CardContent>
    </Card>
  );
}

function PlayerStatsCard({ p, isFocus, match }) {
  const color = p.side === 'near' ? '#c6f432' : '#ff6a48';
  const focusName = match.analysisSubject === 'other'
    ? match.focusLabel || 'focus'
    : match.player?.name || 'you';
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
          <span className="display-title text-xl">
            {p.side === 'near' ? 'Near player' : 'Far player'}
          </span>
          {isFocus && <Badge variant="brand" className="mono-label">{focusName}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <MonoStat label="Distance" value={p.distance_m} unit="m" />
        <MonoStat label="Work rate" value={p.distance_m_per_min} unit="m/min" />
        <MonoStat label="Avg speed (moving)" value={p.avg_speed_mps} unit="m/s" />
        <MonoStat label="Top speed" value={p.top_speed_mps} unit="m/s" />
        <MonoStat label="Court coverage" value={p.coverage_percent} unit="%" />
        <div className="mt-4">
          <span className="mono-label mb-2 block text-muted-foreground">Time in zone (own half)</span>
          <ZoneGrid zones={p.zones} side={p.side} />
        </div>
      </CardContent>
    </Card>
  );
}

export default function MatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);
  const [recalibrating, setRecalibrating] = useState(false);
  const [autoCorners, setAutoCorners] = useState(null);

  const cornersAutoUrl = match?.artifacts?.cornersAuto;
  useEffect(() => {
    if (cornersAutoUrl) {
      fetch(cornersAutoUrl)
        .then((r) => r.json())
        // Don't pre-fill a suggestion that failed the players-on-court check.
        .then((d) => setAutoCorners(d?.plausible === false ? null : d?.corners || null))
        .catch(() => {});
    }
  }, [cornersAutoUrl]);

  // Bumped whenever an action restarts the pipeline, so progress polling resumes.
  const [pollKey, setPollKey] = useState(0);

  useEffect(() => {
    let timer;
    const poll = () =>
      getMatch(id)
        .then((m) => {
          setMatch(m);
          if (['queued', 'processing', 'analyzing'].includes(m.status)) {
            timer = setTimeout(poll, 2000);
          }
        })
        .catch((e) => setError(e.message));
    poll();
    return () => clearTimeout(timer);
  }, [id, pollKey]);

  if (error) return <p className="text-danger">{error}</p>;
  if (!match) return null;

  const a = match.artifacts || {};
  const showCalibration =
    match.status === 'awaiting_calibration' ||
    recalibrating ||
    (['queued', 'processing'].includes(match.status) && !match.court);

  return (
    <>
      <Link to="/matches" className="mono-label mb-4 inline-flex items-center gap-1.5 text-muted-foreground hover:text-brand">
        <ArrowLeft className="h-3.5 w-3.5" /> Matches
      </Link>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl text-foreground">{match.title}</h1>
          <MetaChips match={match} />
        </div>
        <div className="flex gap-2">
          {['awaiting_calibration', 'failed', 'done'].includes(match.status) && (
            <Button
              variant="outline"
              title="Run the full pipeline again with automatic court detection"
              onClick={async () => {
                if (match.status === 'done' && !window.confirm('Re-run the whole analysis with automatic court detection? Current results will be replaced.')) return;
                try {
                  await reprocessMatch(id, true);
                  setRecalibrating(false);
                  setPollKey((k) => k + 1);
                } catch (e) {
                  setError(e.message);
                }
              }}
            >
              <RotateCcw /> {match.status === 'done' ? 'Re-run analysis' : 'Retry automatic detection'}
            </Button>
          )}
          {match.status === 'done' && (
            <Button variant="outline" onClick={() => setRecalibrating(!recalibrating)}>
              <Crosshair /> {recalibrating ? 'Hide calibration' : 'Recalibrate'}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={async () => {
              if (!window.confirm('Delete this match and all its analysis?')) return;
              await deleteMatch(id);
              navigate('/matches');
            }}
          >
            Delete
          </Button>
        </div>
      </div>

      {['queued', 'processing'].includes(match.status) && (
        <div className="mb-6">
          <ProcessingCard match={match} label="Stage 1 · tracking players and pose" />
        </div>
      )}
      {match.status === 'analyzing' && (
        <div className="mb-6">
          <ProcessingCard match={match} label="Stage 2 · court analytics" />
        </div>
      )}

      {match.status === 'failed' && (
        <Card className="mb-6 border-danger/50">
          <CardContent className="pt-6">
            <span className="mono-label text-danger">Analysis failed</span>
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-xs text-danger">
              {match.error}
            </pre>
          </CardContent>
        </Card>
      )}

      {showCalibration && (
        <Card className="mb-6 border-warning/50">
          <CardHeader>
            <CardTitle className="display-title text-2xl">
              Court calibration {['queued', 'processing'].includes(match.status) && '— while the video processes'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CalibrationCanvas
              matchId={id}
              initialPoints={autoCorners}
              onSaved={() => {
                setRecalibrating(false);
                setPollKey((k) => k + 1);
              }}
            />
          </CardContent>
        </Card>
      )}

      {match.status === 'done' && (
        <>
          <InsightReport match={match} />

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            <Card className="overflow-hidden">
              <Tabs defaultValue="overlay">
                <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-3">
                  <TabsTrigger value="overlay" className="mono-label">Skeleton overlay</TabsTrigger>
                  <TabsTrigger value="source" className="mono-label">Original</TabsTrigger>
                </TabsList>
                <TabsContent value="overlay" className="m-0">
                  {a.overlayVideo && <video key="o" src={a.overlayVideo} controls playsInline className="block w-full" />}
                </TabsContent>
                <TabsContent value="source" className="m-0">
                  {a.sourceVideo && <video key="s" src={a.sourceVideo} controls playsInline className="block w-full" />}
                </TabsContent>
              </Tabs>
            </Card>

            <div className="flex flex-col gap-4">
              {(match.stats?.players || []).map((p) => (
                <PlayerStatsCard
                  key={p.id}
                  p={p}
                  isFocus={p.side === match.playerSide}
                  match={match}
                />
              ))}
            </div>
          </div>

          <BrainPanel match={match} />

          <RallyBreakdown match={match} />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {a.heatmap && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="mono-label text-muted-foreground">Movement density</CardTitle>
                </CardHeader>
                <CardContent>
                  <img src={a.heatmap} alt="Movement density heatmap on court" className="mx-auto max-h-[520px]" />
                </CardContent>
              </Card>
            )}
            {a.movementTrail && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="mono-label text-muted-foreground">Movement trails</CardTitle>
                </CardHeader>
                <CardContent>
                  <img src={a.movementTrail} alt="Movement trails on court" className="mx-auto max-h-[520px]" />
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
