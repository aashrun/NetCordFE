import { Crosshair } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Empty, SectionTitle, pct, rallyList } from './parts.jsx';

// What somebody plays next in situations that came again and again.
export default function PredictionCard({ player, name }) {
  const pr = player?.predictions;
  const p = pr?.predictability;
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle
          icon={Crosshair}
          extra={p?.top1 != null && (
            <Badge variant="brand" className="mono-label">
              predictable {pct(p.top1)} (top-3 {pct(p.top3)})
            </Badge>
          )}
        >
          What {name} {name === 'you' ? 'play' : 'plays'} next
        </SectionTitle>
      </CardHeader>
      <CardContent>
        {!pr?.situations?.length ? (
          <Empty>Situations need to repeat at least 4 times before we predict them.</Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {pr.situations.slice(0, 6).map((sit, i) => (
              <div key={i} className="rounded-md border border-border bg-background/60 p-3">
                <p className="text-sm font-semibold text-foreground">{sit.label}</p>
                <p className="mono-label mt-0.5 text-muted-foreground">seen {sit.seen}× · {rallyList(sit.evidence)}</p>
                <div className="mt-2 flex flex-col gap-1">
                  {sit.strokes.map((s) => (
                    <div key={s.stroke} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 text-sm text-foreground">{s.label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(s.p * 100)}%` }} />
                      </div>
                      <span className="mono-label w-10 text-right text-muted-foreground">{pct(s.p)}</span>
                    </div>
                  ))}
                </div>
                {sit.destinations?.length > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    usually to: {sit.destinations.slice(0, 2).map((d) => `${d.label} ${pct(d.p)}`).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
        {p?.shotsEvaluated > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Predictability = how often the top prediction matched what they actually played, each shot predicted only
            from the shots before it ({p.shotsEvaluated} shots; pro-model baseline {pct(p.populationTop1)}).
          </p>
        )}
      </CardContent>
    </Card>
  );
}
