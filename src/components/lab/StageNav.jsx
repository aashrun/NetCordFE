import { Link } from 'react-router-dom';
import { PIPELINE_STAGES } from '../../lib/testingStages.js';
import { cn } from '../../lib/utils.js';

// All stages of the pipeline, to go to another one with the same match.
export default function StageNav({ stage, matchId }) {
  return (
    <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden border border-border bg-border sm:grid-cols-5 xl:grid-cols-9">
      {PIPELINE_STAGES.map((item) => (
        <Link
          key={item.id}
          to={`/testing/${item.id}${matchId ? `?match=${matchId}` : ''}`}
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
  );
}
