import { FileCode2, GitBranch, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/badge.jsx';

const Files = ({ title, names, variant }) => (
  <>
    <span className="mono-label text-muted-foreground">{title}</span>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {names.map((name) => <Badge key={name} variant={variant} className="font-mono text-[10px]">{name}</Badge>)}
    </div>
  </>
);

// What a candidate gets, what it may write, and the files of the main pipeline it must leave alone.
export function StageContract({ stage }) {
  return (
    <>
      <section className="border border-border bg-background p-5">
        <span className="mono-label text-muted-foreground">Isolation contract</span>
        <div className="mt-4"><Files title="Frozen inputs" names={stage.inputs} variant="outline" /></div>
        <div className="mt-4 border-t border-border pt-4"><Files title="Candidate outputs" names={stage.outputs} variant="muted" /></div>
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
    </>
  );
}

export function StagePromise() {
  return (
    <section className="border-l-4 border-brand bg-brand-subtle/30 p-4">
      <div className="flex items-start gap-3">
        <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <p className="text-xs leading-5 text-muted-foreground">
          When you report a miss, I will rework that stage's candidate workspace first. Main code changes only after the candidate is accurate enough and approved.
        </p>
      </div>
    </section>
  );
}
