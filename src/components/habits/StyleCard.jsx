import { Compass } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Empty, SectionTitle } from './parts.jsx';

const STYLE_NAMES = {
  attacker: 'Attacker',
  defender: 'Defender',
  net_controller: 'Net controller',
  flat_fast: 'Flat & fast',
  all_rounder: 'All-rounder',
};

// Attacker, defender, …: how somebody plays, next to the professionals.
export default function StyleCard({ player, name, colour }) {
  const st = player?.style;
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle icon={Compass} extra={<span className={`h-3 w-3 rounded-full ${colour === 'them' ? 'bg-them' : 'bg-you'}`} />}>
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
                      className={`absolute top-0 h-full ${v >= 0 ? 'bg-you' : 'bg-muted-foreground'}`}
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
