import { useState } from 'react';
import { Eye, FolderOpen, LoaderCircle, Play } from 'lucide-react';
import { Badge } from '../ui/badge.jsx';
import { Button } from '../ui/button.jsx';
import ArtifactPictures from './ArtifactPictures.jsx';
import ArtifactViewer from './ArtifactViewer.jsx';
import RawResult from './RawResult.jsx';

function ResultStatus({ value }) {
  if (!value) return <Badge variant="muted" className="mono-label">Not run</Badge>;
  const variant = value === 'passed' ? 'success' : value === 'failed' ? 'danger' : 'warning';
  return <Badge variant={variant} className="mono-label">{value.replaceAll('_', ' ')}</Badge>;
}

// The newest candidate of a stage: what it has made, and the button that runs it.
export default function WorkspacePanel({ workspace, running, onRun }) {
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

        <ArtifactPictures artifacts={visualArtifacts} onOpen={setSelectedArtifact} />

        <RawResult workspace={workspace} files={dataArtifacts} />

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

      {selectedArtifact && <ArtifactViewer artifact={selectedArtifact} onClose={() => setSelectedArtifact(null)} />}
    </div>
  );
}
