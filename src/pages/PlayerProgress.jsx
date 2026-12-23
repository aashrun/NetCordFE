import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, Info, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { Loading, PageHeader } from '../components/shared.jsx';
import { getProgress, getPlayer } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';
import { plural } from '../lib/words.js';

const KIND = {
  improvement: { icon: TrendingUp, colour: 'text-success' },
  regression: { icon: TrendingDown, colour: 'text-danger' },
  weakness: { icon: TrendingDown, colour: 'text-warning' },
  note: { icon: Info, colour: 'text-warning' },
};

function Tip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="max-w-[230px] rounded-lg border border-border bg-background px-3 py-2 shadow-xl">
      <p className="numbers text-lg text-foreground">{payload[0].value} <span className="text-sm font-semibold text-muted-foreground">{unit}</span></p>
      <p className="truncate text-sm text-foreground">{row.title}</p>
      <p className="text-[13px] text-muted-foreground">{row.date}</p>
    </div>
  );
}

// One number over the matches. The last value is written out.
function Trend({ title, text, unit, data, field }) {
  const rows = data.filter((d) => d[field] != null);
  if (rows.length < 2) return null;
  const last = rows.at(-1)[field];
  const axis = { fill: 'hsl(var(--muted-foreground))', fontSize: 13 };
  return (
    <figure className="rounded-2xl bg-background p-5">
      <figcaption className="flex items-start justify-between gap-4">
        <span>
          <span className="block text-base font-bold text-foreground">{title}</span>
          <span className="block text-sm text-muted-foreground">{text}</span>
        </span>
        <span className="numbers whitespace-nowrap text-2xl text-foreground">{last}<span className="ml-1 text-sm font-semibold text-muted-foreground">{unit}</span></span>
      </figcaption>
      <div className="mt-4 h-44">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -14 }}>
            <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tick={axis} tickLine={false} axisLine={false} width={44} domain={[0, 'auto']} tickCount={4} />
            <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }} />
            <Line
              type="linear" dataKey={field} stroke="hsl(var(--you))" strokeWidth={2} isAnimationActive={false}
              dot={{ r: 4, fill: 'hsl(var(--you))', stroke: 'hsl(var(--background))', strokeWidth: 2 }} activeDot={{ r: 6, fill: 'hsl(var(--you))', stroke: 'hsl(var(--background))', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export default function PlayerProgress() {
  const { id } = useParams();
  const { account } = useAccount();
  const [progress, setProgress] = useState(null);
  const [player, setPlayer] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setProgress(null);
    Promise.all([getProgress(id), getPlayer(id)]).then(([a, b]) => { setProgress(a); setPlayer(b); }).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-[15px] text-danger">{error}</p>;
  if (!progress || !player) return <Loading />;

  const academy = account?.type === 'academy';
  const n = progress.matchesAnalyzed;
  const data = progress.series.map((s) => {
    const f = (v, by = 1, d = 1) => (v == null ? null : Number((v * by).toFixed(d)));
    const z = s.zones || {};
    return {
      title: s.title,
      date: new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      label: new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      perRally: s.perRallyM,
      avg: f(s.avgSpeed, 3.6),
      top: f(s.topSpeed, 3.6),
      net: z.front_left == null ? null : f(Number(z.front_left) + Number(z.front_right), 1, 0),
      won: s.pointsWon != null && s.pointsWon + s.pointsLost > 0 ? Math.round((100 * s.pointsWon) / (s.pointsWon + s.pointsLost)) : null,
    };
  });

  return (
    <>
      {academy && (
        <Link to="/players" className="mb-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All players
        </Link>
      )}
      <PageHeader
        title={academy ? progress.player.name : 'Your progress'}
        sub={[n ? `${plural(n, 'match', 'matches')} measured` : 'No matches measured yet', progress.player.handedness && `${progress.player.handedness}-handed`].filter(Boolean).join(' · ')}
      >
        <Button asChild size="xl"><Link to={`/matches/new?player=${progress.player.id}`}><Plus /> Add a match</Link></Button>
      </PageHeader>

      {progress.olderMatches > 0 && (
        <p className="mb-8 max-w-2xl rounded-xl border border-warning/60 bg-warning-subtle/50 px-5 py-4 text-[15px] leading-6 text-foreground/85">
          {plural(progress.olderMatches, 'match', 'matches')} from an older version {progress.olderMatches === 1 ? 'is' : 'are'} left out, because distances were measured too long back then.
          Open {progress.olderMatches === 1 ? 'it' : 'them'} below and choose “Read it again” to include {progress.olderMatches === 1 ? 'it' : 'them'}.
        </p>
      )}

      {progress.insights.length > 0 && (
        <ul className="mb-10 grid max-w-3xl gap-3">
          {progress.insights.map((ins) => {
            const k = KIND[ins.kind] || KIND.note;
            return (
              <li key={ins.metric + ins.kind} className="flex gap-3 text-[17px] leading-7 text-foreground">
                <k.icon className={`mt-1 h-5 w-5 shrink-0 ${k.colour}`} strokeWidth={2.3} />{ins.text}
              </li>
            );
          })}
        </ul>
      )}

      {progress.drillPlan?.length > 0 && (
        <section className="mb-12">
          <div className="tramline mb-5" />
          <h2 className="display-title text-[26px] text-foreground">What to train next</h2>
          <ol className="mt-6 grid gap-x-14 gap-y-9 md:grid-cols-2">
            {progress.drillPlan.map((d) => (
              <li key={d.metric} className="flex gap-4">
                <span className="numbers flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-base text-brand-foreground">{d.rank}</span>
                <div>
                  <h3 className="text-xl font-bold leading-8 text-foreground">{d.title}</h3>
                  <p className="mt-1 text-base leading-7 text-foreground/85">{d.protocol}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">Why: {d.why.charAt(0).toLowerCase() + d.why.slice(1)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {n >= 2 ? (
        <section className="mb-12">
          <div className="tramline mb-5" />
          <h2 className="display-title mb-6 text-[26px] text-foreground">Match by match</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Trend title="Rallies won" text="Share of the rallies with a winner" unit="%" data={data} field="won" />
            <Trend title="Metres in an average rally" text="Long rallies make this go up too" unit="m" data={data} field="perRally" />
            <Trend title="Usual speed" text="While moving" unit="km/h" data={data} field="avg" />
            <Trend title="Fastest move" text="The best moment of each match" unit="km/h" data={data} field="top" />
            <Trend title="Time at the net" text="Share of the rally time in the front 2 m" unit="%" data={data} field="net" />
          </div>
        </section>
      ) : n === 1 && (
        <p className="mb-12 max-w-xl text-[17px] leading-7 text-muted-foreground">One match is measured. From the second one on, you see here what changes.</p>
      )}

      {player.matches?.length > 0 && (
        <section>
          <div className="tramline mb-5" />
          <h2 className="display-title mb-6 text-[26px] text-foreground">Matches</h2>
          <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {player.matches.map((m) => <MatchCard key={m.id} match={{ ...m, player: { name: progress.player.name } }} showPlayer={m.analysisSubject === 'other'} />)}
          </div>
        </section>
      )}
    </>
  );
}
