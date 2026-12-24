import { Swords, Target } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Empty, SectionTitle, rallyList } from './parts.jsx';

// What to do against this opponent, with the rallies that show why.
export default function GamePlan({ plan, opponentName }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle icon={Swords} extra={<Badge variant="outline" className="mono-label">vs {opponentName}</Badge>}>
          Game plan
        </SectionTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {plan?.length ? (
          plan.map((item, i) => (
            <div key={i} className="rounded-md border border-border bg-background/60 p-3">
              <div className="flex items-start gap-2">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.why}
                    {rallyList(item.evidence) ? ` · ${rallyList(item.evidence)}` : ''}
                  </p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <Empty>Not enough repeated evidence for a game plan yet — longer footage (or more matches against this opponent) unlocks it.</Empty>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          Every item is computed from this match's measured shots and movement; nothing is based on a single rally.
        </p>
      </CardContent>
    </Card>
  );
}
