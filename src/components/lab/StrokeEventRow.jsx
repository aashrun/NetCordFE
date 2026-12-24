import { Play } from 'lucide-react';

const STROKE_OPTIONS = [
  'short serve', 'flick serve', 'smash', 'half smash', 'drop', 'clear',
  'drive', 'block', 'lift', 'flat lift', 'push', 'attacking push',
  'dribble', 'tap', 'cross net', 'net shot', 'unclear',
];

// One hit that the candidate has found: real or not, which stroke, and whose.
export default function StrokeEventRow({ event, index, label, onSeek, onChange }) {
  return (
    <div className="grid gap-3 px-4 py-3 md:grid-cols-[80px_minmax(130px,1fr)_150px_160px_110px] md:items-center">
      <button type="button" onClick={onSeek} className="flex items-center gap-2 text-left font-mono text-xs font-semibold text-brand hover:underline">
        <Play className="h-3.5 w-3.5" /> {event.timeSec.toFixed(2)}s
      </button>
      <div className="min-w-0">
        <span className="block text-xs font-semibold text-foreground">Event {index + 1}: {event.predictedStroke}</span>
        <span className="font-mono text-[10px] text-muted-foreground">predicted {event.predictedPlayer} · frame {event.frame}</span>
      </div>
      <select
        value={label.verdict || 'unreviewed'}
        onChange={(e) => onChange({ verdict: e.target.value })}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
      >
        <option value="unreviewed">Not reviewed</option>
        <option value="valid_hit">Real contact</option>
        <option value="false_positive">False contact</option>
      </select>
      <select
        value={label.actualStroke || ''}
        disabled={label.verdict === 'false_positive'}
        onChange={(e) => onChange({ actualStroke: e.target.value })}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-45"
      >
        <option value="">Actual stroke…</option>
        {STROKE_OPTIONS.map((stroke) => <option key={stroke} value={stroke}>{stroke}</option>)}
      </select>
      <select
        value={label.actualPlayer || ''}
        disabled={label.verdict === 'false_positive'}
        onChange={(e) => onChange({ actualPlayer: e.target.value })}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-45"
      >
        <option value="">Hitter…</option>
        <option value="near">Near</option>
        <option value="far">Far</option>
      </select>
    </div>
  );
}
