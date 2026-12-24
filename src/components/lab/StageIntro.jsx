import { Badge } from '../ui/badge.jsx';

const EXPERIMENT_LOOP = [
  ['01', 'Freeze input', 'Snapshot only the files this functionality needs.'],
  ['02', 'Edit candidate', 'Rework temporary code without touching production.'],
  ['03', 'Run isolated', 'Write every generated artifact into the workspace output folder.'],
  ['04', 'Judge accuracy', 'Review footage, labels, metrics, and failure cases.'],
  ['05', 'Promote', 'Port approved behavior into main code and run regression.'],
];

// What this stage does, the question it has to answer, and how an experiment goes.
export default function StageIntro({ stage }) {
  return (
    <>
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
    </>
  );
}
