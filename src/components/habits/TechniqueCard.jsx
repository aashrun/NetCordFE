import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Empty, Finding, SectionTitle, pct } from './parts.jsx';

const TECH_ROWS = [
  ['overhead', 'contactHeight', 'Overhead contact height', (v) => `${v} torso`],
  ['overhead', 'elbowAngle', 'Arm extension at contact', (v) => `${Math.round(v)}°`],
  ['overhead', 'prepSec', 'Racket up before contact', (v) => `${v}s`],
  ['overhead', 'swingSpeed', 'Overhead swing speed', (v) => `${v}/s`],
  ['net', 'reach', 'Reach at the net', (v) => `${v} torso`],
];

// How the arm and the racket move at the moment of the hit.
export default function TechniqueCard({ player, name, reference }) {
  const tc = player?.technique;
  const fam = tc?.byFamily || {};
  const compared = Boolean(reference?.technique_overhead);        // only a camera that stands like on television allows it
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle
          icon={Activity}
          extra={tc?.handedness?.hand && (
            <Badge variant="outline" className="mono-label">{tc.handedness.hand}-handed ({pct(tc.handedness.share)} of {tc.handedness.n})</Badge>
          )}
        >
          {name}: stroke technique
        </SectionTitle>
      </CardHeader>
      <CardContent>
        {!tc ? (
          <Empty>Not enough strokes with a clear view of the body.</Empty>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {TECH_ROWS.map(([f, key, label, fmt]) => {
                const mine = fam[f]?.[key];
                const pro = reference?.[`technique_${f}`]?.[key];
                if (!mine) return null;
                return (
                  <div key={key + f} className="rounded-md bg-muted px-3 py-2">
                    <span className="mono-label block text-muted-foreground">{label}</span>
                    <span className="display-title text-xl text-foreground">{fmt(mine.median)}</span>
                    <span className="mono-label block text-muted-foreground">
                      {pro != null ? `pros ${fmt(pro)} · ` : ''}n={mine.n}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {tc.findings?.length ? tc.findings.map((f, i) => <Finding key={i} f={f} />) : (
                <Empty>
                  {compared
                    ? 'No technique indicator is clearly outside the pro range in this footage.'
                    : 'From this camera an arm looks different than on television. So nobody is compared with professionals here.'}
                </Empty>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Measured from 2D video at the moment of contact, using only strokes the classifier is confident about
              ({tc.confidentStrokes} of {tc.strokesMeasured}). Indicators, not a coach's verdict — camera angle matters.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
