import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CircleAlert,
  Eye,
  FileCode2,
  FileJson2,
  FlaskConical,
  FolderOpen,
  GitBranch,
  Image as ImageIcon,
  LoaderCircle,
  Maximize2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Snowflake,
  ThumbsDown,
  ThumbsUp,
  Video,
  X,
} from 'lucide-react';
import { Badge } from '../components/ui/badge.jsx';
import { Button } from '../components/ui/button.jsx';
import CalibrationCanvas from '../components/CalibrationCanvas.jsx';
import { PageHeader, StatusBadge } from '../components/shared.jsx';
import {
  createTestingWorkspace,
  getMatch,
  listMatches,
  listTestingWorkspaces,
  runTestingWorkspace,
  saveTestingWorkspaceLabels,
  saveTestingWorkspaceReview,
} from '../lib/api.js';
import { PIPELINE_STAGES, pipelineStage } from '../lib/testingStages.js';
import { cn } from '../lib/utils.js';

const EXPERIMENT_LOOP = [
  ['01', 'Freeze input', 'Snapshot only the files this functionality needs.'],
  ['02', 'Edit candidate', 'Rework temporary code without touching production.'],
  ['03', 'Run isolated', 'Write every generated artifact into the workspace output folder.'],
  ['04', 'Judge accuracy', 'Review footage, labels, metrics, and failure cases.'],
  ['05', 'Promote', 'Port approved behavior into main code and run regression.'],
];

function reviewStorageKey(matchId, stageId, experimentId = 'stage') {
  return `netcord_lab_review:${matchId}:${stageId}:${experimentId}`;
}

function BaselinePreview({ stage, match }) {
  const artifacts = match?.artifacts || {};
  const coachSummary = match?.aiInsights?.coach?.coachSummary || match?.aiInsights?.summary;

  if ([1, 2].includes(stage.id) && artifacts.thumb) {
    return <img src={artifacts.thumb} alt="Baseline reference frame" className="aspect-video w-full object-cover" />;
  }

  if ([3, 4, 5, 6, 7].includes(stage.id) && artifacts.overlayVideo) {
    return (
      <video
        src={artifacts.overlayVideo}
        controls
        preload="metadata"
        className="aspect-video w-full bg-black object-contain"
      />
    );
  }

  if (stage.id === 8 && coachSummary) {
    return (
      <div className="border-l-4 border-brand bg-brand-subtle/30 p-5">
        <span className="mono-label text-brand-subtle-foreground">Current production reference</span>
        <p className="mt-3 text-sm leading-6 text-foreground">{coachSummary}</p>
      </div>
    );
  }

  if (stage.id === 9 && (artifacts.heatmap || artifacts.movementTrail)) {
    return (
      <div className="grid gap-px bg-border sm:grid-cols-2">
        {[['Heatmap', artifacts.heatmap], ['Movement trail', artifacts.movementTrail]].map(([label, src]) => (
          src && (
            <figure key={label} className="bg-background p-3">
              <img src={src} alt={label} className="aspect-square w-full object-contain" />
              <figcaption className="mono-label mt-2 text-muted-foreground">{label}</figcaption>
            </figure>
          )
        ))}
      </div>
    );
  }

  return null;
}

function formatBytes(value) {
  if (!Number.isFinite(value)) return '';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function ResultStatus({ value }) {
  if (!value) return <Badge variant="muted" className="mono-label">Not run</Badge>;
  const variant = value === 'passed' ? 'success' : value === 'failed' ? 'danger' : 'warning';
  return <Badge variant={variant} className="mono-label">{value.replaceAll('_', ' ')}</Badge>;
}

const STROKE_OPTIONS = [
  'short serve', 'flick serve', 'smash', 'half smash', 'drop', 'clear',
  'drive', 'block', 'lift', 'flat lift', 'push', 'attacking push',
  'dribble', 'tap', 'cross net', 'net shot', 'unclear',
];

function CourtGroundTruthPanel({ matchId, workspace, onWorkspace, onError }) {
  const [saving, setSaving] = useState(false);
  const candidateCorners = workspace?.candidateResult?.candidate_corners;

  if (!workspace || !candidateCorners?.length) return null;

  const confirm = async (corners) => {
    setSaving(true);
    onError(null);
    try {
      await saveTestingWorkspaceLabels(matchId, 2, workspace.experimentId, {
        ...(workspace.operatorLabels || {}),
        courtCorners: corners,
        courtApproved: true,
      });
      const rerun = await runTestingWorkspace(matchId, 2, workspace.experimentId);
      onWorkspace(rerun);
    } catch (error) {
      onError(error.message);
      throw error;
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border-t border-border bg-background p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="mono-label text-brand">Your court ground truth</span>
          <h3 className="display-title mt-1 text-xl text-foreground">Align every projected line to paint</h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
            Drag the four corners. Confirming saves your geometry in this temporary workspace and reruns only Stage 2.
          </p>
        </div>
        {saving && <Badge variant="warning" className="mono-label">Rerunning candidate</Badge>}
      </div>
      <CalibrationCanvas
        matchId={matchId}
        initialPoints={candidateCorners}
        onConfirm={confirm}
        confirmLabel="Approve geometry and rerun"
      />
    </section>
  );
}

function StrokeGroundTruthPanel({ matchId, workspace, fallbackVideo, onWorkspace, onError }) {
  const videoRef = useRef(null);
  const events = workspace?.candidateResult?.annotation_queue || [];
  const [strokeEvents, setStrokeEvents] = useState({});
  const [missedContacts, setMissedContacts] = useState('');
  const [saving, setSaving] = useState(false);
  const reviewVideo = workspace?.artifacts?.find((artifact) => artifact.name === 'stroke_review.mp4')?.url || fallbackVideo;

  useEffect(() => {
    setStrokeEvents(workspace?.operatorLabels?.strokeEvents || {});
    setMissedContacts(workspace?.operatorLabels?.missedContacts || '');
  }, [workspace?.experimentId, workspace?.operatorLabels?.updatedAt]);

  if (!workspace || events.length === 0) return null;

  const seek = (seconds) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, seconds - 0.45);
    videoRef.current.play().catch(() => {});
  };

  const patchEvent = (id, patch) => {
    setStrokeEvents((current) => ({
      ...current,
      [id]: { ...(current[id] || {}), ...patch },
    }));
  };

  const save = async () => {
    setSaving(true);
    onError(null);
    try {
      await saveTestingWorkspaceLabels(matchId, 7, workspace.experimentId, {
        ...(workspace.operatorLabels || {}),
        strokeEvents,
        missedContacts,
      });
      const rerun = await runTestingWorkspace(matchId, 7, workspace.experimentId);
      onWorkspace(rerun);
    } catch (error) {
      onError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border-t border-border bg-background">
      <div className="border-b border-border p-5">
        <span className="mono-label text-brand">Human ground truth</span>
        <h3 className="display-title mt-1 text-xl text-foreground">Label what actually happened</h3>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
          Click an event to jump to it. Mark false contacts and supply the real stroke; only these labels count toward accuracy.
        </p>
      </div>
      {reviewVideo && (
        <video ref={videoRef} src={reviewVideo} controls preload="metadata" className="aspect-video w-full bg-black object-contain" />
      )}
      <div className="divide-y divide-border border-y border-border">
        {events.map((event, index) => {
          const label = strokeEvents[event.id] || {};
          return (
            <div key={event.id} className="grid gap-3 px-4 py-3 md:grid-cols-[80px_minmax(130px,1fr)_150px_160px_110px] md:items-center">
              <button type="button" onClick={() => seek(event.timeSec)} className="flex items-center gap-2 text-left font-mono text-xs font-semibold text-brand hover:underline">
                <Play className="h-3.5 w-3.5" /> {event.timeSec.toFixed(2)}s
              </button>
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-foreground">Event {index + 1}: {event.predictedStroke}</span>
                <span className="font-mono text-[10px] text-muted-foreground">predicted {event.predictedPlayer} · frame {event.frame}</span>
              </div>
              <select
                value={label.verdict || 'unreviewed'}
                onChange={(eventChange) => patchEvent(event.id, { verdict: eventChange.target.value })}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
              >
                <option value="unreviewed">Not reviewed</option>
                <option value="valid_hit">Real contact</option>
                <option value="false_positive">False contact</option>
              </select>
              <select
                value={label.actualStroke || ''}
                disabled={label.verdict === 'false_positive'}
                onChange={(eventChange) => patchEvent(event.id, { actualStroke: eventChange.target.value })}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-45"
              >
                <option value="">Actual stroke…</option>
                {STROKE_OPTIONS.map((stroke) => <option key={stroke} value={stroke}>{stroke}</option>)}
              </select>
              <select
                value={label.actualPlayer || ''}
                disabled={label.verdict === 'false_positive'}
                onChange={(eventChange) => patchEvent(event.id, { actualPlayer: eventChange.target.value })}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-45"
              >
                <option value="">Hitter…</option>
                <option value="near">Near</option>
                <option value="far">Far</option>
              </select>
            </div>
          );
        })}
      </div>
      <div className="p-5">
        <label className="mono-label text-muted-foreground" htmlFor="missed-contacts">Missed contacts and timestamps</label>
        <textarea
          id="missed-contacts"
          value={missedContacts}
          onChange={(event) => setMissedContacts(event.target.value)}
          placeholder="Example: 3.82s, Lakshya, smash — no event was generated"
          className="mt-2 min-h-20 w-full resize-y rounded-md border border-input bg-surface/35 p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="mt-3 flex justify-end">
          <Button onClick={save} disabled={saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />} Save labels and rescore
          </Button>
        </div>
      </div>
    </section>
  );
}

function StrategyAuditPanel({ workspace }) {
  const result = workspace?.candidateResult;
  const claims = result?.claim_audit || [];
  const hypotheses = result?.competing_hypotheses || [];
  if (!claims.length) return null;

  return (
    <section className="border-t border-border bg-background">
      <div className="border-b border-border p-5">
        <Badge variant="danger" className="mono-label">Publication blocked</Badge>
        <h3 className="display-title mt-3 text-xl text-foreground">The old summary does not survive evidence review</h3>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
          Measured position, tactical intent, and rally causality are now audited separately.
        </p>
      </div>
      <div className="divide-y divide-border">
        {claims.map((claim) => (
          <div key={claim.claim} className="grid gap-2 px-5 py-4 md:grid-cols-[minmax(180px,0.8fr)_150px_minmax(240px,1.2fr)] md:items-start">
            <p className="text-sm font-semibold leading-5 text-foreground">{claim.claim}</p>
            <Badge variant={claim.verdict === 'factual_error' || claim.verdict === 'reject_causal_claim' ? 'danger' : 'warning'} className="mono-label w-fit">
              {claim.verdict.replaceAll('_', ' ')}
            </Badge>
            <p className="text-xs leading-5 text-muted-foreground">{claim.reason}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-border bg-surface/30 p-5">
        <span className="mono-label text-brand">Competing explanations to test</span>
        <div className="mt-3 grid gap-px border border-border bg-border md:grid-cols-2">
          {hypotheses.map((hypothesis) => (
            <div key={hypothesis.name} className="bg-background p-4">
              <h4 className="text-sm font-semibold text-foreground">{hypothesis.name}</h4>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{hypothesis.meaning}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkspacePanel({ workspace, running, onRun }) {
  const [selectedArtifact, setSelectedArtifact] = useState(null);

  if (!workspace) {
    return (
      <div className="border-t border-border bg-surface/35 p-8 text-center">
        <FolderOpen className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-3 text-sm font-semibold text-foreground">No isolated workspace yet</p>
        <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-muted-foreground">
          Create one to freeze this match's stage inputs and generate a separate candidate file, output folder, and review record.
        </p>
      </div>
    );
  }

  const artifacts = workspace.artifacts || [];
  const visualArtifacts = artifacts.filter((artifact) => ['image', 'video'].includes(artifact.type));
  const dataArtifacts = artifacts.filter((artifact) => ['json', 'text'].includes(artifact.type));
  const result = workspace.candidateResult || workspace.validation;

  return (
    <div className="border-t border-border bg-surface/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="mono-label">Candidate workspace</Badge>
          <ResultStatus value={result?.status} />
          <span className="text-xs text-muted-foreground">
            {new Date(workspace.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            <Eye className="h-3.5 w-3.5" /> You judge these outputs
          </span>
          <Button size="sm" variant="outline" onClick={onRun} disabled={running}>
            {running ? <LoaderCircle className="animate-spin" /> : <Play />} Run candidate
          </Button>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="mono-label text-brand">Generated output</span>
            <h3 className="display-title mt-1 text-xl text-foreground">Inspect the candidate yourself</h3>
          </div>
          <span className="font-mono text-xs text-muted-foreground">{artifacts.length} files</span>
        </div>

        {visualArtifacts.length > 0 ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {visualArtifacts.map((artifact) => (
              <figure key={artifact.name} className="border border-border bg-background">
                {artifact.type === 'image' ? (
                  <button
                    type="button"
                    onClick={() => setSelectedArtifact(artifact)}
                    className="group relative block w-full bg-black/95"
                    title={`Open ${artifact.name} full size`}
                  >
                    <img src={artifact.url} alt={artifact.name} className="aspect-[4/3] w-full object-contain" />
                    <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-md bg-black/70 text-white opacity-80 transition-opacity group-hover:opacity-100">
                      <Maximize2 className="h-4 w-4" />
                    </span>
                  </button>
                ) : (
                  <video src={artifact.url} controls preload="metadata" className="aspect-video w-full bg-black object-contain" />
                )}
                <figcaption className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-foreground">
                    {artifact.type === 'image' ? <ImageIcon className="h-3.5 w-3.5 shrink-0 text-brand" /> : <Video className="h-3.5 w-3.5 shrink-0 text-brand" />}
                    <span className="truncate">{artifact.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">{formatBytes(artifact.size)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-4 border border-dashed border-border px-5 py-10 text-center">
            <ImageIcon className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-2 text-sm font-semibold text-foreground">No visual outputs yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Run the candidate to generate images, timelines, or video overlays.</p>
          </div>
        )}

        {(workspace.validation || workspace.candidateResult || dataArtifacts.length > 0) && (
          <details className="mt-4 border border-border bg-background">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-foreground">
              <span className="flex items-center gap-2"><FileJson2 className="h-4 w-4 text-brand" /> Raw result data</span>
              <span className="font-mono text-[10px] font-normal text-muted-foreground">No interpretation</span>
            </summary>
            <pre className="max-h-[520px] overflow-auto border-t border-border bg-[#0b0d0e] p-4 text-xs leading-5 text-[#d9e3dc]">
              {JSON.stringify(workspace.validation || workspace.candidateResult, null, 2)}
            </pre>
            <div className="flex flex-wrap gap-2 border-t border-border p-3">
              {dataArtifacts.map((artifact) => (
                <a key={artifact.name} href={artifact.url} target="_blank" rel="noreferrer" className="font-mono text-[10px] text-brand hover:underline">
                  {artifact.name}
                </a>
              ))}
            </div>
          </details>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="border border-border bg-background p-3">
            <span className="mono-label text-muted-foreground">Workspace</span>
            <code className="mt-2 block break-all text-xs leading-5 text-foreground">{workspace.workspace}</code>
          </div>
          <div className="border border-border bg-background p-3">
            <span className="mono-label text-muted-foreground">Candidate code</span>
            <code className="mt-2 block break-all text-xs leading-5 text-foreground">{workspace.candidate || `${workspace.workspace}/candidate.py`}</code>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(workspace.inputs?.present || []).map((name) => <Badge key={name} variant="outline" className="font-mono text-[10px]">{name}</Badge>)}
          {(workspace.inputs?.missing || []).map((name) => <Badge key={name} variant="warning" className="font-mono text-[10px]">missing: {name}</Badge>)}
        </div>
      </div>

      {selectedArtifact && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Inspect ${selectedArtifact.name}`}>
          <button type="button" onClick={() => setSelectedArtifact(null)} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-black" aria-label="Close artifact viewer">
            <X className="h-5 w-5" />
          </button>
          <div className="flex max-h-full max-w-full flex-col">
            <img src={selectedArtifact.url} alt={selectedArtifact.name} className="min-h-0 max-h-[calc(100vh-90px)] max-w-full object-contain" />
            <span className="mt-2 text-center font-mono text-xs text-white/75">{selectedArtifact.name}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Testing() {
  const { stageId } = useParams();
  const stage = pipelineStage(stageId);
  const [searchParams, setSearchParams] = useSearchParams();
  const [matches, setMatches] = useState(null);
  const [match, setMatch] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [creating, setCreating] = useState(false);
  const [runningCandidate, setRunningCandidate] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  const [error, setError] = useState(null);
  const [review, setReview] = useState({ checks: {}, notes: '', decision: 'not_reviewed' });

  const selectedId = searchParams.get('match') || matches?.[0]?.id || '';
  const latestWorkspace = workspaces[0] || null;

  useEffect(() => {
    listMatches().then(setMatches).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMatch(null);
      setWorkspaces([]);
      return;
    }
    setError(null);
    getMatch(selectedId).then(setMatch).catch((err) => setError(err.message));
    listTestingWorkspaces(selectedId, stage.id)
      .then(setWorkspaces)
      .catch((err) => setError(err.message));
  }, [selectedId, stage.id]);

  useEffect(() => {
    if (!selectedId) {
      setReview({ checks: {}, notes: '', decision: 'not_reviewed' });
      return;
    }
    if (latestWorkspace?.operatorReview) {
      setReview(latestWorkspace.operatorReview);
      return;
    }
    try {
      const saved = window.localStorage.getItem(reviewStorageKey(selectedId, stage.id, latestWorkspace?.experimentId));
      setReview(saved ? JSON.parse(saved) : { checks: {}, notes: '', decision: 'not_reviewed' });
    } catch {
      setReview({ checks: {}, notes: '', decision: 'not_reviewed' });
    }
  }, [selectedId, stage.id, latestWorkspace?.experimentId, latestWorkspace?.operatorReview?.updatedAt]);

  const saveReview = (next) => {
    setReview(next);
    if (selectedId) {
      window.localStorage.setItem(reviewStorageKey(selectedId, stage.id, latestWorkspace?.experimentId), JSON.stringify(next));
    }
  };

  const persistReview = async () => {
    if (!selectedId || !latestWorkspace) return;
    setSavingReview(true);
    setError(null);
    try {
      const saved = await saveTestingWorkspaceReview(selectedId, stage.id, latestWorkspace.experimentId, review);
      setReview(saved);
      setWorkspaces((current) => current.map((item) => (
        item.experimentId === latestWorkspace.experimentId ? { ...item, operatorReview: saved } : item
      )));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingReview(false);
    }
  };

  const createWorkspace = async () => {
    if (!selectedId) return;
    setCreating(true);
    setError(null);
    try {
      const workspace = await createTestingWorkspace(selectedId, stage.id);
      setWorkspaces((current) => [workspace, ...current]);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const updateWorkspace = (updated) => {
    setWorkspaces((current) => current.map((item) => (
      item.experimentId === updated.experimentId ? updated : item
    )));
  };

  const runCandidate = async () => {
    if (!selectedId || !latestWorkspace) return;
    setRunningCandidate(true);
    setError(null);
    try {
      const updated = await runTestingWorkspace(
        selectedId,
        stage.id,
        latestWorkspace.experimentId
      );
      updateWorkspace(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunningCandidate(false);
    }
  };

  const completedChecks = useMemo(
    () => stage.humanChecks.filter((_, index) => review.checks[index]).length,
    [review.checks, stage.humanChecks]
  );
  const hasPreview = Boolean(
    ([1, 2].includes(stage.id) && match?.artifacts?.thumb)
    || ([3, 4, 5, 6, 7].includes(stage.id) && match?.artifacts?.overlayVideo)
    || (stage.id === 8 && (match?.aiInsights?.coach?.coachSummary || match?.aiInsights?.summary))
    || (stage.id === 9 && (match?.artifacts?.heatmap || match?.artifacts?.movementTrail))
  );

  return (
    <>
      <PageHeader
        title="Isolation lab"
        sub="Temporary stage workspaces for improving one singles-analysis function without changing the main pipeline."
      >
        <Badge variant="warning" className="mono-label">Temporary</Badge>
      </PageHeader>

      <section className="mb-5 grid gap-3 border-y border-border bg-surface/45 px-4 py-4 lg:grid-cols-[minmax(240px,1fr)_auto_auto] lg:items-end">
        <label>
          <span className="mono-label mb-2 block text-muted-foreground">Fixture match</span>
          <select
            value={selectedId}
            onChange={(event) => {
              const next = new URLSearchParams(searchParams);
              next.set('match', event.target.value);
              setSearchParams(next);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            {(matches || []).map((item) => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 lg:pb-1">
          {match && <StatusBadge status={match.status} pct={match.progressPct} />}
          {match?.player && <Badge variant="outline">{match.player.name}</Badge>}
        </div>
        <Button onClick={createWorkspace} disabled={!selectedId || creating}>
          {creating ? <LoaderCircle className="animate-spin" /> : <FlaskConical />}
          Create workspace
        </Button>
      </section>

      {error && (
        <div className="mb-5 flex items-start gap-3 border border-danger/35 bg-danger-subtle p-4 text-sm text-danger">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!selectedId && matches?.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-16 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="display-title mt-4 text-2xl text-foreground">Upload a fixture match first</h2>
          <p className="mt-2 text-sm text-muted-foreground">The lab freezes inputs from an existing analysis.</p>
          <Button asChild className="mt-5"><Link to="/matches">Open matches <ArrowRight /></Link></Button>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 border border-border bg-background">
            <div className="p-5">
              <div className="flex items-center gap-2">
                <span className="mono-label flex h-7 w-7 items-center justify-center bg-brand text-brand-foreground">{stage.id}</span>
                <Badge variant="muted" className="mono-label">Isolated function</Badge>
              </div>
              <h2 className="display-title mt-4 text-3xl text-foreground">{stage.title}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{stage.summary}</p>
              <div className="mt-5 border-l-4 border-brand bg-brand-subtle/30 px-4 py-3 text-sm font-semibold leading-6 text-foreground">
                {stage.question}
              </div>
            </div>

            <div className="grid gap-px border-y border-border bg-border sm:grid-cols-5">
              {EXPERIMENT_LOOP.map(([number, title, text]) => (
                <div key={number} className="bg-surface/45 p-3">
                  <span className="font-mono text-[10px] text-brand">{number}</span>
                  <span className="mt-2 block text-xs font-semibold text-foreground">{title}</span>
                  <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>

            {hasPreview && (
              <div>
                <div className="flex items-center gap-2 border-b border-border px-4 py-2">
                  <Snowflake className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="mono-label text-muted-foreground">Production baseline reference only</span>
                </div>
                <BaselinePreview stage={stage} match={match} />
              </div>
            )}

            <WorkspacePanel
              workspace={latestWorkspace}
              running={runningCandidate}
              onRun={runCandidate}
            />
            {stage.id === 2 && (
              <CourtGroundTruthPanel
                matchId={selectedId}
                workspace={latestWorkspace}
                onWorkspace={updateWorkspace}
                onError={setError}
              />
            )}
            {stage.id === 7 && (
              <StrokeGroundTruthPanel
                matchId={selectedId}
                workspace={latestWorkspace}
                fallbackVideo={match?.artifacts?.overlayVideo}
                onWorkspace={updateWorkspace}
                onError={setError}
              />
            )}
            {stage.id === 8 && <StrategyAuditPanel workspace={latestWorkspace} />}
          </div>

          <aside className="space-y-5">
            <section className="border border-border bg-background p-5">
              <span className="mono-label text-muted-foreground">Isolation contract</span>
              <div className="mt-4">
                <span className="mono-label text-muted-foreground">Frozen inputs</span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {stage.inputs.map((item) => <Badge key={item} variant="outline" className="font-mono text-[10px]">{item}</Badge>)}
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-4">
                <span className="mono-label text-muted-foreground">Candidate outputs</span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {stage.outputs.map((item) => <Badge key={item} variant="muted" className="font-mono text-[10px]">{item}</Badge>)}
                </div>
              </div>
            </section>

            <section className="border border-border bg-background p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand" />
                <span className="mono-label text-muted-foreground">Production boundary</span>
              </div>
              <div className="mt-4 space-y-2">
                {stage.productionTargets.map((target) => (
                  <div key={target} className="flex items-start gap-2 text-xs leading-5 text-foreground">
                    <GitBranch className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <code>{target}</code>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                These files are references only. We port an approved candidate into them later; the main pipeline never imports temporary code.
              </p>
            </section>

            <section className="border border-border bg-background p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label text-muted-foreground">Your accuracy decision</span>
                <span className="text-xs font-semibold text-foreground">{completedChecks}/{stage.humanChecks.length}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                The candidate status is diagnostic only. Your decision is the authority for this workspace.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => saveReview({ ...review, decision: 'accurate' })}
                  className={cn(
                    'flex min-h-16 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors',
                    review.decision === 'accurate'
                      ? 'border-success bg-success-subtle text-success'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  <ThumbsUp className="h-4 w-4" /> Accurate
                </button>
                <button
                  type="button"
                  onClick={() => saveReview({ ...review, decision: 'needs_work' })}
                  className={cn(
                    'flex min-h-16 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors',
                    review.decision === 'needs_work'
                      ? 'border-danger bg-danger-subtle text-danger'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  <ThumbsDown className="h-4 w-4" /> Needs work
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {stage.humanChecks.map((check, index) => (
                  <label key={check} className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-foreground">
                    <input
                      type="checkbox"
                      checked={Boolean(review.checks[index])}
                      onChange={(event) => saveReview({
                        ...review,
                        checks: { ...review.checks, [index]: event.target.checked },
                      })}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#c6f432]"
                    />
                    <span>{check}</span>
                  </label>
                ))}
              </div>
              <textarea
                value={review.notes}
                onChange={(event) => saveReview({ ...review, notes: event.target.value })}
                placeholder="Accuracy, misses, edge cases, rework notes"
                className="mt-4 min-h-24 w-full resize-y rounded-md border border-input bg-surface/40 p-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => saveReview({ checks: {}, notes: '', decision: 'not_reviewed' })}
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <Button size="sm" onClick={persistReview} disabled={!latestWorkspace || savingReview}>
                  {savingReview ? <LoaderCircle className="animate-spin" /> : <Save />}
                  Save decision
                </Button>
              </div>
            </section>

            <section className="border-l-4 border-brand bg-brand-subtle/30 p-4">
              <div className="flex items-start gap-3">
                <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <p className="text-xs leading-5 text-muted-foreground">
                  When you report a miss, I will rework that stage's candidate workspace first. Main code changes only after the candidate is accurate enough and approved.
                </p>
              </div>
            </section>
          </aside>
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden border border-border bg-border sm:grid-cols-5 xl:grid-cols-9">
        {PIPELINE_STAGES.map((item) => (
          <Link
            key={item.id}
            to={`/testing/${item.id}${selectedId ? `?match=${selectedId}` : ''}`}
            className={cn(
              'min-w-0 bg-background px-3 py-3 transition-colors hover:bg-surface',
              item.id === stage.id && 'bg-brand-subtle/45'
            )}
          >
            <span className="mono-label text-muted-foreground">0{item.id}</span>
            <span className="mt-2 block truncate text-xs font-semibold text-foreground">{item.navLabel}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
