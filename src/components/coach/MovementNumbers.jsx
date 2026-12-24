import { ZoneGrid } from '../shared.jsx';

// Distance, speed and time in each part of the court, both players next to each other.
export default function MovementNumbers({ match, names }) {
  const side = match.playerSide || 'near';
  const you = match.stats?.players?.find((p) => p.side === side);
  const them = match.stats?.players?.find((p) => p.side !== side);
  const r = (p, key) => p?.in_rallies?.[key];
  const rows = [
    ['Distance, whole video', (p) => p?.distance_m, 'm'],
    ['Distance in rallies', (p) => r(p, 'distance_m'), 'm'],
    ['Average speed while moving', (p) => p?.avg_speed_mps, 'm/s'],
    ['Average speed in rallies', (p) => r(p, 'avg_speed_mps'), 'm/s'],
    ['Top speed', (p) => p?.top_speed_mps, 'm/s'],
    ['Metres per minute', (p) => p?.distance_m_per_min, 'm'],
    ['Share of the half court visited', (p) => p?.coverage_percent, '%'],
    ['Followed in the video', (p) => (p?.presence != null ? Math.round(p.presence * 100) : null), '%'],
  ].filter(([, get]) => get(you) != null || get(them) != null);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <table className="w-full self-start text-[15px]">
        <thead>
          <tr className="text-left text-sm text-muted-foreground">
            <th className="py-2 font-medium" />
            <th className="py-2 pr-2 text-right font-semibold">{names.you}</th>
            <th className="py-2 text-right font-semibold">{names.them}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, get, unit]) => (
            <tr key={label} className="border-t border-border">
              <td className="py-2.5 text-foreground">{label}</td>
              {[you, them].map((p, i) => (
                <td key={i} className="py-2.5 pl-3 text-right tabular-nums text-foreground">
                  {get(p) ?? '–'} <span className="text-muted-foreground">{unit}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-6">
        {[[you, names.you, 'you'], [them, names.them, 'them']].map(([p, name, colour]) => p && (
          <div key={name}>
            <p className="mb-2 text-sm font-semibold text-foreground">{name}</p>
            <ZoneGrid zones={p.in_rallies?.zones || p.zones} colour={colour} />
          </div>
        ))}
      </div>
    </div>
  );
}
