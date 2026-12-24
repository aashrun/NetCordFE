import { useState } from 'react';
import { Badge } from '../ui/badge.jsx';
import CalibrationCanvas from '../calibration/CalibrationCanvas.jsx';
import { runTestingWorkspace, saveTestingWorkspaceLabels } from '../../lib/api.js';

// The corners of the court as a person sees them; the candidate runs again with them.
export default function CourtGroundTruthPanel({ matchId, workspace, onWorkspace, onError }) {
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
