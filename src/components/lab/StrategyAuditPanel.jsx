import { Badge } from '../ui/badge.jsx';

// Which sentences of a summary are carried by what was measured, and which are not.
export default function StrategyAuditPanel({ workspace }) {
  const result = workspace?.candidateResult;
  const claims = result?.claim_audit || [];
  const hypotheses = result?.competing_hypotheses || [];
  if (!claims.length) return null;

  return (
    <section className="border-t border-border bg-background">
      <div className="border-b border-border p-5">
        <Badge variant="danger" className="mono-label">Publication blocked</Badge>
        <h3 className="display-title mt-3 text-xl text-foreground">The old summary does not survive evidence review</h3>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
          Measured position, tactical intent, and rally causality are now audited separately.
        </p>
      </div>
      <div className="divide-y divide-border">
        {claims.map((claim) => (
          <div key={claim.claim} className="grid gap-2 px-5 py-4 md:grid-cols-[minmax(180px,0.8fr)_150px_minmax(240px,1.2fr)] md:items-start">
            <p className="text-sm font-semibold leading-5 text-foreground">{claim.claim}</p>
            <Badge variant={claim.verdict === 'factual_error' || claim.verdict === 'reject_causal_claim' ? 'danger' : 'warning'} className="mono-label w-fit">
              {claim.verdict.replaceAll('_', ' ')}
            </Badge>
            <p className="text-xs leading-5 text-muted-foreground">{claim.reason}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-border bg-surface/30 p-5">
        <span className="mono-label text-brand">Competing explanations to test</span>
        <div className="mt-3 grid gap-px border border-border bg-border md:grid-cols-2">
          {hypotheses.map((hypothesis) => (
            <div key={hypothesis.name} className="bg-background p-4">
              <h4 className="text-sm font-semibold text-foreground">{hypothesis.name}</h4>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{hypothesis.meaning}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
