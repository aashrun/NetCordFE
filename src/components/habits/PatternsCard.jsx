import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Empty, SectionTitle, rallyList } from './parts.jsx';

const PATTERN_KIND = {
  zone_tendency: 'From a zone',
  response: 'Reply habit',
  direction: 'Direction',
  sequence: 'Combination',
  serve: 'Serve',
  finisher: 'Point-winner',
  error_source: 'Error source',
};
const confVariant = (c) => (c === 'high' ? 'brand' : c === 'medium' ? 'muted' : 'outline');

// What somebody does again and again.
export default function PatternsCard({ player, name }) {
  const pats = player?.patterns || [];
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle icon={Sparkles} extra={<Badge variant="outline" className="mono-label">{pats.length} patterns</Badge>}>
          {name}: stroke patterns
        </SectionTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {pats.length === 0 && <Empty>No pattern is both frequent (≥5 shots) and distinctive enough yet.</Empty>}
        {pats.map((p, i) => (
          <div key={i} className="rounded-md border border-border bg-background/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="muted" className="mono-label">{PATTERN_KIND[p.kind] || p.kind}</Badge>
              <Badge variant={confVariant(p.confidence)} className="mono-label">{p.confidence}</Badge>
              <span className="mono-label text-muted-foreground">
                {p.count}/{p.support}{p.lift && p.lift < 10 ? ` · ${p.lift.toFixed(1)}× usual` : ''}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-foreground">{p.text}</p>
            {rallyList(p.evidence) && <p className="mt-1 text-xs text-muted-foreground">{rallyList(p.evidence)}</p>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
