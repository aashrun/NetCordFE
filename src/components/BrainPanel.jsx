import { useEffect, useState } from 'react';
import { Activity, Compass, Crosshair, Footprints, Lightbulb, Sparkles, Swords, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs.jsx';
import { Badge } from './ui/badge.jsx';

const PLAYER_DOT = { near: '#c6f432', far: '#ff6a48' };
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const confVariant = (c) => (c === 'high' ? 'brand' : c === 'medium' ? 'muted' : 'outline');
const sevVariant = (s) => (s === 'high' ? 'danger' : s === 'medium' ? 'warning' : 'muted');

const STYLE_NAMES = {
  attacker: 'Attacker',
  defender: 'Defender',
  net_controller: 'Net controller',
  flat_fast: 'Flat & fast',
  all_rounder: 'All-rounder',
};

const PATTERN_KIND = {
  zone_tendency: 'From a zone',
  response: 'Reply habit',
  direction: 'Direction',
  sequence: 'Combination',
  serve: 'Serve',
  finisher: 'Point-winner',
  error_source: 'Error source',
};

function SectionTitle({ icon: Icon, children, extra }) {
  return (
    <CardTitle className="flex flex-wrap items-center gap-2">
      <Icon className="h-4 w-4 text-brand" />
      <span className="display-title text-xl">{children}</span>
      {extra}
    </CardTitle>
  );
}

function Empty({ children }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function Finding({ f }) {
  return (
    <div className="rounded-md border border-border bg-background/60 p-3">
      <div className="flex items-start gap-2">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div className="min-w-0">
          <p className="text-sm text-foreground">{f.text}</p>
          {f.evidence && <p className="mt-1 text-xs text-muted-foreground">{f.evidence}</p>}
        </div>
        {f.severity && (
          <Badge variant={sevVariant(f.severity)} className="mono-label ml-auto shrink-0">{f.severity}</Badge>
        )}
      </div>
    </div>
  );
}

function rallyList(evidence) {
  if (!evidence?.length) return null;
  const nums = evidence.map((r) => {
    const n = Number(String(r).split('-').pop());
    return Number.isFinite(n) ? n + 1 : r;
  });
  return `rallies ${nums.slice(0, 8).join(', ')}${nums.length > 8 ? '…' : ''}`;
}

function GamePlan({ plan, opponentName }) {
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

function StyleCard({ player, name }) {
  const st = player?.style;
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle icon={Compass} extra={<span className="h-2.5 w-2.5 rounded-sm" style={{ background: PLAYER_DOT[player?.side] }} />}>
          {name}: game style
        </SectionTitle>
      </CardHeader>
      <CardContent>
        {!st ? (
          <Empty>Needs about one full game (60+ classified shots) to read a style reliably.</Empty>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" className="mono-label">{STYLE_NAMES[st.primary] || st.primary}</Badge>
              {st.secondary && <Badge variant="outline" className="mono-label">{STYLE_NAMES[st.secondary]}</Badge>}
              <span className="mono-label text-muted-foreground">
                {st.sample?.shots} shots · vs pro norms
              </span>
            </div>
            <p className="mt-2 text-sm text-foreground">{st.headline}</p>
            <div className="mt-3 grid gap-1.5">
              {Object.entries(st.scores || {}).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="mono-label w-28 shrink-0 text-muted-foreground">{STYLE_NAMES[k]}</span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="absolute left-1/2 top-0 h-full w-px bg-border" />
                    <div
                      className={`absolute top-0 h-full ${v >= 0 ? 'bg-brand' : 'bg-coral'}`}
                      style={v >= 0 ? { left: '50%', width: `${Math.min(v, 1.5) / 1.5 * 50}%` } : { right: '50%', width: `${Math.min(-v, 1.5) / 1.5 * 50}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {st.traits?.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1">
                {st.traits.map((t) => (
                  <li key={t.feature} className="text-sm text-foreground">• {t.text}</li>
                ))}
              </ul>
            )}
            {st.vsOpponent?.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1">
                {st.vsOpponent.map((t, i) => (
                  <li key={i} className="text-xs text-muted-foreground">↔ {t}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PatternsCard({ player, name }) {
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
                {p.count}/{p.support}{p.lift ? ` · ${p.lift}× usual` : ''}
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

function PredictionCard({ player, name }) {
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
          What {name} plays next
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

function CourtBase({ movement, side, reference }) {
  // Own half, net at the top. x: -3.05..3.05 m, depth 0..6.7 m.
  const W = 220;
  const H = 240;
  const sx = (lat) => W / 2 + (lat / 3.05) * (W / 2 - 10);
  const sy = (d) => 10 + (d / 6.7) * (H - 20);
  const base = movement?.base;
  const ref = reference?.[`movement_${side}`];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[240px] w-[220px] shrink-0 rounded-md bg-surface">
      <rect x={sx(-3.05)} y={sy(0)} width={sx(3.05) - sx(-3.05)} height={sy(6.7) - sy(0)} fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
      <line x1={sx(-3.05)} y1={sy(1.98)} x2={sx(3.05)} y2={sy(1.98)} stroke="hsl(var(--border))" />
      <line x1={sx(-3.05)} y1={sy(5.94)} x2={sx(3.05)} y2={sy(5.94)} stroke="hsl(var(--border))" />
      <line x1={sx(0)} y1={sy(1.98)} x2={sx(0)} y2={sy(6.7)} stroke="hsl(var(--border))" />
      <line x1={sx(-2.59)} y1={sy(0)} x2={sx(-2.59)} y2={sy(6.7)} stroke="hsl(var(--border))" strokeDasharray="3 3" />
      <line x1={sx(2.59)} y1={sy(0)} x2={sx(2.59)} y2={sy(6.7)} stroke="hsl(var(--border))" strokeDasharray="3 3" />
      <text x={W / 2} y={8} textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">NET</text>
      {ref?.baseDepth != null && (
        <circle cx={sx(ref.baseLateral || 0)} cy={sy(ref.baseDepth)} r="7" fill="none" stroke="hsl(var(--muted-foreground))" strokeDasharray="2 2" />
      )}
      {base && <circle cx={sx(base.lateralM)} cy={sy(base.depthFromNetM)} r="7" fill={PLAYER_DOT[side]} />}
    </svg>
  );
}

function MovementCard({ player, name, reference }) {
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
              <CourtBase movement={mv} side={side} reference={reference} />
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

const TECH_ROWS = [
  ['overhead', 'contactHeight', 'Overhead contact height', (v) => `${v} torso`],
  ['overhead', 'elbowAngle', 'Arm extension at contact', (v) => `${Math.round(v)}°`],
  ['overhead', 'prepSec', 'Racket up before contact', (v) => `${v}s`],
  ['overhead', 'swingSpeed', 'Overhead swing speed', (v) => `${v}/s`],
  ['net', 'reach', 'Reach at the net', (v) => `${v} torso`],
];

function TechniqueCard({ player, name, reference }) {
  const tc = player?.technique;
  const fam = tc?.byFamily || {};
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
                <Empty>No technique indicator is clearly outside the pro range in this footage.</Empty>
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

export default function BrainPanel({ match }) {
  const [brain, setBrain] = useState(null);
  const url = match.artifacts?.brain;
  useEffect(() => {
    if (url) fetch(url).then((r) => r.json()).then(setBrain).catch(() => setBrain(null));
  }, [url]);
  if (!url || !brain?.players) return null;

  const focusSide = match.playerSide || 'near';
  const oppSide = focusSide === 'near' ? 'far' : 'near';
  const focusName = match.analysisSubject === 'other' ? match.focusLabel || 'Focus player' : 'You';
  const oppName = match.opponentName || 'Opponent';
  const focus = brain.players[focusSide];
  const opp = brain.players[oppSide];
  const ref = brain.proReference || {};

  return (
    <Card className="mt-4 overflow-hidden">
      <Tabs defaultValue="plan">
        <TabsList className="w-full flex-wrap justify-start gap-1 rounded-none border-b border-border bg-transparent px-3 py-1 h-auto">
          <TabsTrigger value="plan" className="mono-label">Game plan & scouting</TabsTrigger>
          <TabsTrigger value="patterns" className="mono-label">Patterns & prediction</TabsTrigger>
          <TabsTrigger value="movement" className="mono-label">Movement & footwork</TabsTrigger>
          <TabsTrigger value="technique" className="mono-label">Technique</TabsTrigger>
        </TabsList>
        <div className="p-4">
          <TabsContent value="plan" className="m-0 grid gap-4 lg:grid-cols-2">
            <GamePlan plan={brain.gamePlan?.[focusSide]} opponentName={oppName} />
            <StyleCard player={opp} name={oppName} />
            <PredictionCard player={opp} name={oppName} />
            <PatternsCard player={opp} name={oppName} />
          </TabsContent>
          <TabsContent value="patterns" className="m-0 grid gap-4 lg:grid-cols-2">
            <StyleCard player={focus} name={focusName} />
            <PredictionCard player={focus} name={focusName === 'You' ? 'you' : focusName} />
            <div className="lg:col-span-2">
              <PatternsCard player={focus} name={focusName} />
            </div>
          </TabsContent>
          <TabsContent value="movement" className="m-0 grid gap-4 lg:grid-cols-2">
            <MovementCard player={focus} name={focusName} reference={ref} />
            <MovementCard player={opp} name={oppName} reference={ref} />
          </TabsContent>
          <TabsContent value="technique" className="m-0 grid gap-4 lg:grid-cols-2">
            <TechniqueCard player={focus} name={focusName} reference={ref} />
            <TechniqueCard player={opp} name={oppName} reference={ref} />
          </TabsContent>
          <p className="mt-4 text-xs text-muted-foreground">
            {(brain.quality?.caveats || []).join(' ')}
          </p>
        </div>
      </Tabs>
    </Card>
  );
}
