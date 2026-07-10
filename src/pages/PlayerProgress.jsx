import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { ArrowLeft, TrendingUp, TrendingDown, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx';
import { Badge } from '../components/ui/badge.jsx';
import { PageHeader, Delta } from '../components/shared.jsx';
import { MatchCard } from './Matches.jsx';
import { getProgress, getPlayer } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';

const LIME = '#c6f432';
const CORAL = '#ff6a48';
const CHALK = 'rgba(237,245,238,0.35)';

const INSIGHT_STYLE = {
  improvement: { variant: 'brand', icon: TrendingUp, label: 'Improvement' },
  regression: { variant: 'danger', icon: TrendingDown, label: 'Regression' },
  weakness: { variant: 'danger', icon: TrendingDown, label: 'Weakness' },
  note: { variant: 'warning', icon: Info, label: 'Note' },
};

function TrendCard({ title, data, lines }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="mono-label text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="rgba(237,245,238,0.07)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: CHALK, fontSize: 11, fontFamily: 'Plus Jakarta Sans' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: CHALK, fontSize: 11, fontFamily: 'Plus Jakarta Sans' }} tickLine={false} axisLine={false} />
            <ChartTooltip
              contentStyle={{
                background: '#0d1512', border: '1px solid rgba(237,245,238,0.15)',
                borderRadius: 8, fontSize: 12, fontFamily: 'Plus Jakarta Sans',
              }}
              labelStyle={{ color: CHALK }}
            />
            {lines.length > 1 && <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Plus Jakarta Sans' }} />}
            {lines.map((l) => (
              <Line
                key={l.key}
                type="monotone"
                dataKey={l.key}
                name={l.name}
                stroke={l.color}
                strokeWidth={2}
                dot={{ r: 3, fill: l.color, strokeWidth: 0 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default function PlayerProgress() {
  const { id } = useParams();
  const { account } = useAccount();
  const [progress, setProgress] = useState(null);
  const [player, setPlayer] = useState(null);

  useEffect(() => {
    getProgress(id).then(setProgress).catch(() => {});
    getPlayer(id).then(setPlayer).catch(() => {});
  }, [id]);

  if (!progress || !player) return null;

  const isAcademy = account?.type === 'academy';
  const chartData = progress.series.map((s, i) => ({
    label: new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    idx: i + 1,
    coverage: s.coverage,
    workRate: s.distancePerMin,
    avgSpeed: s.avgSpeed,
    topSpeed: s.topSpeed,
    pointsWon: s.pointsWon,
    pointsLost: s.pointsLost,
  }));

  const d = progress.deltas;

  return (
    <>
      {isAcademy && (
        <Link to="/players" className="mono-label mb-4 inline-flex items-center gap-1.5 text-muted-foreground hover:text-brand">
          <ArrowLeft className="h-3.5 w-3.5" /> Players
        </Link>
      )}
      <PageHeader
        title={progress.player.name}
        sub={`${progress.matchesAnalyzed} analyzed match${progress.matchesAnalyzed === 1 ? '' : 'es'}${
          progress.player.handedness ? ` · ${progress.player.handedness}-handed` : ''
        }`}
      />

      {progress.matchesAnalyzed === 0 && (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            No analyzed matches yet. Upload one from the Matches page and calibrate the court — progress
            tracking starts with the first completed analysis.
          </CardContent>
        </Card>
      )}

      {d && (
        <Card className="mb-4">
          <CardContent className="flex flex-wrap gap-x-10 gap-y-3 pt-6">
            {[
              ['Coverage', 'coverage'],
              ['Work rate', 'distancePerMin'],
              ['Avg speed', 'avgSpeed'],
              ['Top speed', 'topSpeed'],
            ].map(([label, key]) => (
              <div key={key}>
                <span className="mono-label block text-muted-foreground">{label}</span>
                <div className="mt-1 flex items-center gap-3">
                  <span className="mono-label text-muted-foreground">prev</span>
                  <Delta value={d.vsPrevious[key]} />
                  <span className="mono-label text-muted-foreground">first</span>
                  <Delta value={d.vsFirst[key]} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {progress.insights.length > 0 && (
        <div className="mb-6 flex flex-col gap-2">
          {progress.insights.map((ins, i) => {
            const s = INSIGHT_STYLE[ins.kind] || INSIGHT_STYLE.note;
            return (
              <Card key={i}>
                <CardContent className="flex items-center gap-3 py-3">
                  <s.icon className={`h-4 w-4 shrink-0 ${ins.kind === 'improvement' ? 'text-brand' : ins.kind === 'note' ? 'text-warning' : 'text-danger'}`} />
                  <Badge variant={s.variant} className="mono-label shrink-0">{s.label}</Badge>
                  <span className="text-sm text-foreground">{ins.text}</span>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {progress.drillPlan?.length > 0 && (
        <Card className="mb-6 border-brand/30">
          <CardHeader className="pb-2">
            <CardTitle className="display-title text-2xl">Training plan</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {progress.drillPlan.map((drill) => (
              <div key={drill.metric} className="rounded-md border border-border bg-background/60 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand" className="mono-label">#{drill.rank}</Badge>
                  <span className="display-title text-lg text-foreground">{drill.title}</span>
                  <Badge variant="muted" className="mono-label">seen in {drill.seenIn} signal{drill.seenIn === 1 ? '' : 's'}</Badge>
                </div>
                <p className="mt-2 text-sm text-foreground">{drill.protocol}</p>
                <p className="mt-1 text-xs text-muted-foreground">{drill.why}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {chartData.length >= 2 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TrendCard title="Court coverage (%)" data={chartData} lines={[{ key: 'coverage', name: 'coverage', color: LIME }]} />
          <TrendCard title="Work rate (m/min)" data={chartData} lines={[{ key: 'workRate', name: 'work rate', color: LIME }]} />
          <TrendCard
            title="Speed (m/s)"
            data={chartData}
            lines={[
              { key: 'avgSpeed', name: 'avg', color: LIME },
              { key: 'topSpeed', name: 'top', color: CORAL },
            ]}
          />
          {chartData.some((c) => c.pointsWon !== null) && (
            <TrendCard
              title="Points per match"
              data={chartData}
              lines={[
                { key: 'pointsWon', name: 'won', color: LIME },
                { key: 'pointsLost', name: 'lost', color: CORAL },
              ]}
            />
          )}
        </div>
      )}

      {progress.latest?.strokeMix && Object.keys(progress.latest.strokeMix).length > 0 && (
        <Card className="mt-4">
          <CardHeader className="pb-2">
            <CardTitle className="mono-label text-muted-foreground">Stroke mix by match</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {progress.series.filter((s) => s.strokeMix).map((s) => (
              <div key={s.matchId} className="flex flex-wrap items-center gap-2">
                <span className="mono-label w-40 truncate text-muted-foreground">{s.title}</span>
                {Object.entries(s.strokeMix).sort((a, b) => b[1] - a[1]).map(([stroke, count]) => (
                  <Badge key={stroke} variant="muted" className="mono-label">{stroke} ×{count}</Badge>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {chartData.length === 1 && progress.matchesAnalyzed > 0 && (
        <p className="text-sm text-muted-foreground">
          Trends unlock after a second analyzed match.
        </p>
      )}

      {player.matches?.length > 0 && (
        <>
          <h2 className="display-title mb-4 mt-10 text-2xl text-foreground">Match library</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {player.matches.map((m) => (
              <MatchCard key={m.id} match={{ ...m, player: { name: progress.player.name } }} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
