import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CircleAlert,
  FileCode2,
  FlaskConical,
  FolderOpen,
  GitBranch,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import { Badge } from '../components/ui/badge.jsx';
import { Button } from '../components/ui/button.jsx';
import { PageHeader, StatusBadge } from '../components/shared.jsx';
import {
  createTestingWorkspace,
  getMatch,
  listMatches,
  listTestingWorkspaces,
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

function reviewStorageKey(matchId, stageId) {
  return `netcord_lab_review:${matchId}:${stageId}`;
}

function BaselinePreview({ stage, match }) {
  const artifacts = match?.artifacts || {};
  const coachSummary = match?.aiInsights?.coach?.coachSummary || match?.aiInsights?.summary;

  if ([1, 2].includes(stage.id) && artifacts.thumb) {
    return <img src={artifacts.thumb} alt="Baseline reference frame" className="aspect-video w-full object-cover" />;
  }

  if ([3, 5].includes(stage.id) && artifacts.overlayVideo) {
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

function WorkspacePanel({ workspace }) {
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

  return (
    <div className="border-t border-border bg-surface/35 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="brand" className="mono-label">Workspace ready</Badge>
        <span className="text-xs text-muted-foreground">
          {new Date(workspace.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="border border-border bg-background p-3">
          <span className="mono-label text-muted-foreground">Workspace</span>
          <code className="mt-2 block break-all text-xs leading-5 text-foreground">{workspace.workspace}</code>
        </div>
        <div className="border border-border bg-background p-3">
          <span className="mono-label text-muted-foreground">Candidate code</span>
          <code className="mt-2 block break-all text-xs leading-5 text-foreground">
            {workspace.candidate || `${workspace.workspace}/candidate.py`}
          </code>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(workspace.inputs?.present || []).map((name) => (
          <Badge key={name} variant="outline" className="font-mono text-[10px]">{name}</Badge>
        ))}
        {(workspace.inputs?.missing || []).map((name) => (
          <Badge key={name} variant="warning" className="font-mono text-[10px]">missing: {name}</Badge>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Future rework for this functionality belongs in this candidate file. Its outputs remain isolated until an approved implementation is deliberately ported into production.
      </p>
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
  const [error, setError] = useState(null);
  const [review, setReview] = useState({ checks: {}, notes: '' });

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
      setReview({ checks: {}, notes: '' });
      return;
    }
    try {
      const saved = window.localStorage.getItem(reviewStorageKey(selectedId, stage.id));
      setReview(saved ? JSON.parse(saved) : { checks: {}, notes: '' });
    } catch {
      setReview({ checks: {}, notes: '' });
    }
  }, [selectedId, stage.id]);

  const saveReview = (next) => {
    setReview(next);
    if (selectedId) {
      window.localStorage.setItem(reviewStorageKey(selectedId, stage.id), JSON.stringify(next));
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

  const completedChecks = useMemo(
    () => stage.humanChecks.filter((_, index) => review.checks[index]).length,
    [review.checks, stage.humanChecks]
  );
  const hasPreview = Boolean(
    ([1, 2].includes(stage.id) && match?.artifacts?.thumb)
    || ([3, 5].includes(stage.id) && match?.artifacts?.overlayVideo)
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

            <WorkspacePanel workspace={latestWorkspace} />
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
                <span className="mono-label text-muted-foreground">Accuracy review</span>
                <span className="text-xs font-semibold text-foreground">{completedChecks}/{stage.humanChecks.length}</span>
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
                  onClick={() => saveReview({ checks: {}, notes: '' })}
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <Link to={`/matches/${selectedId}`} className="flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                  Match reference <ArrowRight className="h-3.5 w-3.5" />
                </Link>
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
