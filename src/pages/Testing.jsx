import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CircleAlert, FlaskConical, FolderOpen, LoaderCircle, Snowflake } from 'lucide-react';
import { Badge } from '../components/ui/badge.jsx';
import { Button } from '../components/ui/button.jsx';
import { PageHeader, StatusLine } from '../components/shared.jsx';
import BaselinePreview, { hasBaseline } from '../components/lab/BaselinePreview.jsx';
import CourtGroundTruthPanel from '../components/lab/CourtGroundTruthPanel.jsx';
import ReviewPanel from '../components/lab/ReviewPanel.jsx';
import StageIntro from '../components/lab/StageIntro.jsx';
import StageNav from '../components/lab/StageNav.jsx';
import { StageContract, StagePromise } from '../components/lab/StageRules.jsx';
import StrategyAuditPanel from '../components/lab/StrategyAuditPanel.jsx';
import StrokeGroundTruthPanel from '../components/lab/StrokeGroundTruthPanel.jsx';
import WorkspacePanel from '../components/lab/WorkspacePanel.jsx';
import { pipelineStage } from '../lib/testingStages.js';
import { useLab } from '../lib/useLab.js';

function PickMatch({ lab, onPick }) {
  return (
    <section className="mb-5 grid gap-3 border-y border-border bg-surface/45 px-4 py-4 lg:grid-cols-[minmax(240px,1fr)_auto_auto] lg:items-end">
      <label>
        <span className="mono-label mb-2 block text-muted-foreground">Fixture match</span>
        <select
          value={lab.matchId}
          onChange={(event) => onPick(event.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        >
          {(lab.matches || []).map((item) => (
            <option key={item.id} value={item.id}>{item.title}</option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2 lg:pb-1">
        {lab.match && <StatusLine match={lab.match} />}
        {lab.match?.player && <Badge variant="outline">{lab.match.player.name}</Badge>}
      </div>
      <Button onClick={lab.create} disabled={!lab.matchId || lab.busy === 'create'}>
        {lab.busy === 'create' ? <LoaderCircle className="animate-spin" /> : <FlaskConical />}
        Create workspace
      </Button>
    </section>
  );
}

function NoMatchYet() {
  return (
    <div className="border border-dashed border-border px-6 py-16 text-center">
      <FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" />
      <h2 className="display-title mt-4 text-2xl text-foreground">Upload a fixture match first</h2>
      <p className="mt-2 text-sm text-muted-foreground">The lab freezes inputs from an existing analysis.</p>
      <Button asChild className="mt-5"><Link to="/matches">Open matches <ArrowRight /></Link></Button>
    </div>
  );
}

// The Lab: one stage of the pipeline, taken out, so that something new can be tried without touching the real one.
export default function Testing() {
  const stage = pipelineStage(useParams().stageId);
  const [search, setSearch] = useSearchParams();
  const lab = useLab(stage.id, search.get('match'));
  const { match, matchId, workspace } = lab;
  const pick = (id) => {
    const next = new URLSearchParams(search);
    next.set('match', id);
    setSearch(next);
  };
  const truth = { matchId, workspace, onWorkspace: lab.change, onError: lab.setError };

  return (
    <>
      <PageHeader
        title="Isolation lab"
        sub="Temporary stage workspaces for improving one singles-analysis function without changing the main pipeline."
      >
        <Badge variant="warning" className="mono-label">Temporary</Badge>
      </PageHeader>
      <PickMatch lab={lab} onPick={pick} />

      {lab.error && (
        <div className="mb-5 flex items-start gap-3 border border-danger/35 bg-danger-subtle p-4 text-sm text-danger">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{lab.error}</span>
        </div>
      )}

      {!matchId && lab.matches?.length === 0 ? <NoMatchYet /> : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 border border-border bg-background">
            <StageIntro stage={stage} />
            {hasBaseline(stage, match) && (
              <div>
                <div className="flex items-center gap-2 border-b border-border px-4 py-2">
                  <Snowflake className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="mono-label text-muted-foreground">Production baseline reference only</span>
                </div>
                <BaselinePreview stage={stage} match={match} />
              </div>
            )}
            <WorkspacePanel workspace={workspace} running={lab.busy === 'run'} onRun={lab.run} />
            {stage.id === 2 && <CourtGroundTruthPanel {...truth} />}
            {stage.id === 7 && <StrokeGroundTruthPanel {...truth} fallbackVideo={match?.artifacts?.overlayVideo} />}
            {stage.id === 8 && <StrategyAuditPanel workspace={workspace} />}
          </div>

          <aside className="space-y-5">
            <StageContract stage={stage} />
            <ReviewPanel checks={stage.humanChecks} decision={lab.decision} canSave={Boolean(workspace)} />
            <StagePromise />
          </aside>
        </div>
      )}
      <StageNav stage={stage} matchId={matchId} />
    </>
  );
}
