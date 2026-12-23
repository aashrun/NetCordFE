import { useEffect, useState } from 'react';
import { Brain } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card.jsx';
import { Button } from './ui/button.jsx';
import { Badge } from './ui/badge.jsx';
import { Progress } from './ui/progress.jsx';
import { getTrainingStatus, trainStrokeModel } from '../lib/api.js';

// Stroke-classifier training, one click. The operator relabels strokes in the
// rally breakdown; those corrections are the training set. This card shows the
// count and trains when ready — no terminal, no Python.
export default function TrainingCard() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const load = () => getTrainingStatus().then(setStatus).catch(() => {});
  useEffect(() => { load(); }, []);

  const train = async () => {
    setBusy(true); setError(null); setResult(null);
    try {
      const res = await trainStrokeModel();
      setResult(res);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!status) return null;
  const pct = Math.min(100, Math.round((status.labelCount / status.minLabels) * 100));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-brand" />
          <span className="text-lg font-bold">Teach it the names of the shots</span>
          {status.modelTrained && <Badge variant="brand" className="mono-label">trained</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Correct wrong names in a report (For coaches, Shot by shot). NetCord learns from every correction and needs {status.minLabels} to start.
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="mono-label text-muted-foreground">
            {status.labelCount} of {status.minLabels} corrections
          </span>
          {!status.ready && <span className="mono-label text-muted-foreground">{status.remaining} to go</span>}
        </div>
        <Progress value={pct} className="mt-2 h-1.5" />
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={train} disabled={!status.ready || busy}>
            {busy ? 'Learning …' : status.modelTrained ? 'Learn again' : 'Learn from the corrections'}
          </Button>
          {result?.accuracy && (
            <span className="mono-label text-brand">right in tests: {result.accuracy}</span>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </CardContent>
    </Card>
  );
}
