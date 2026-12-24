import { Footprints } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import CourtBase from './CourtBase.jsx';
import { Empty, Finding, SectionTitle, pct } from './parts.jsx';

// Base, first move, footwork, and the way to every corner.
export default function MovementCard({ player, name, reference, colour }) {
  const mv = player?.movement;
  const fw = player?.footwork;
  const side = player?.side;
  const refM = reference?.[`movement_${side}`] || {};
  const refF = reference?.footwork || {};
  const findings = [...(mv?.findings || []), ...(fw?.findings || [])];
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle icon={Footprints}>{name}: movement & footwork</SectionTitle>
      </CardHeader>
      <CardContent>
        {!mv ? (
          <Empty>Not enough tracked exchanges to measure movement.</Empty>
        ) : (
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex flex-col items-center gap-1">
              <CourtBase movement={mv} side={side} reference={reference} colour={colour} />
              <span className="mono-label text-muted-foreground">ready position (filled) vs pros (dashed)</span>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-2 self-start">
              {[
                ['Base from net', `${mv.base.depthFromNetM} m`, refM.baseDepth != null ? `pros ${refM.baseDepth} m` : null],
                ['Recovered to base', pct(mv.recovery.rate), refM.recoveryRate != null ? `pros ${pct(refM.recoveryRate)}` : null],
                ['First move after their hit', mv.reaction ? `${mv.reaction.medianSec}s` : '—', refM.reactionSec != null ? `pros ${refM.reactionSec}s` : null],
                ['Settled at their contact', pct(fw?.readyAtContact?.rate), refF.readyRate?.[side] != null ? `pros ${pct(refF.readyRate[side])}` : null],
                ['Lunge stride', fw?.lunge ? `${fw.lunge.medianStrideM} m` : '—', refF.lungeStrideM != null ? `pros ${refF.lungeStrideM} m` : null],
                ['Push back from net', fw?.pushBack ? `${fw.pushBack.medianSec}s` : '—', refF.pushBackSec != null ? `pros ${refF.pushBackSec}s` : null],
              ].map(([label, value, ref]) => (
                <div key={label} className="rounded-md bg-muted px-3 py-2">
                  <span className="mono-label block text-muted-foreground">{label}</span>
                  <span className="display-title text-xl text-foreground">{value}</span>
                  {ref && <span className="mono-label block text-muted-foreground">{ref}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
        {mv?.cornerReach && Object.keys(mv.cornerReach).length > 0 && (
          <div className="mt-4">
            <span className="mono-label text-muted-foreground">Getting to each corner (median speed)</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(mv.cornerReach).map(([c, v]) => (
                <Badge key={c} variant="outline" className="mono-label">{v.label}: {v.medianSpeedMps} m/s · n={v.n}</Badge>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {findings.length ? findings.map((f, i) => <Finding key={i} f={f} />) : (
            mv && <Empty>No movement or footwork measure is clearly outside the pro range.</Empty>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
