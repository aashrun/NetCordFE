import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import StrokeEventRow from './StrokeEventRow.jsx';
import { runTestingWorkspace, saveTestingWorkspaceLabels } from '../../lib/api.js';

// What really happened, hit by hit; the candidate is counted again with it.
export default function StrokeGroundTruthPanel({ matchId, workspace, fallbackVideo, onWorkspace, onError }) {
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
        {events.map((event, index) => (
          <StrokeEventRow
            key={event.id} event={event} index={index} label={strokeEvents[event.id] || {}}
            onSeek={() => seek(event.timeSec)} onChange={(patch) => patchEvent(event.id, patch)}
          />
        ))}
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
