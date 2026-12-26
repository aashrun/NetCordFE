import { useRef, useState } from 'react';
import { SKILL, SKILLS } from '../../lib/skills.js';
import { useWidth } from '../../lib/useWidth.js';
import { cn } from '../../lib/utils.js';
import { shortDay } from '../../lib/words.js';

const [H, TOP, LOW] = [320, 14, 42];
const BEST = [59, 87];        // where the world's best are, on the scale from 0 to 100 (NetCordML/skills/measure.py)
const colour = (name) => `var(--line-${name})`;

// Labels at the ends of the lines, moved apart where they would lie on each other.
function spread(rows, gap) {
  const out = [...rows].sort((a, b) => a.y - b.y);
  for (let k = 0; k < 40; k += 1) {
    let moved = false;
    for (let i = 1; i < out.length; i += 1) {
      const d = gap - (out[i].y - out[i - 1].y);
      if (d > 0.1) { out[i].y += d / 2; out[i - 1].y -= d / 2; moved = true; }
    }
    if (!moved) break;
  }
  return out;
}

// The six skills over the matches, one line each. picked: this line stands out and the others step back.
export default function SkillLines({ matches, picked, onPick }) {
  const box = useRef(null);
  const wide = useWidth(box) || 720;
  const [over, setOver] = useState(null);
  const rows = matches.filter((m) => m.level);
  const small = wide < 560;
  const [left, right] = [30, small ? 12 : 104];
  const x = (i) => left + ((wide - left - right) * (rows.length === 1 ? 0.5 : i / (rows.length - 1)));
  const [lo, hi] = [Math.min(20, ...rows.flatMap((m) => Object.values(m.level).filter((v) => v != null).map((v) => Math.floor(v / 10) * 10))), 100];
  const y = (v) => TOP + ((hi - v) / (hi - lo)) * (H - TOP - LOW);
  const lines = SKILLS.map((name) => ({ name, at: rows.map((m, i) => (m.level[name] == null ? null : [x(i), y(m.level[name]), m.level[name]])) })).filter((l) => l.at.some(Boolean));
  const ends = spread(lines.map((l) => { const e = l.at.findLast(Boolean); return { name: l.name, x: e[0], y: e[1], from: e[1] }; }), 19);
  const faint = (name) => picked && picked !== name;
  const every = Math.ceil(rows.length / Math.max(2, Math.floor((wide - left - right) / 76)));
  // Under a match stands its day; when several were played on one day and there is room, their names tell them apart
  const days = rows.map((m) => shortDay(m.date));
  const letters = Math.floor(((wide - left - right) * every) / Math.max(rows.length - 1, 1) / 10.5);
  const named = new Set(days).size < days.length && letters >= 12;
  const under = (m, i) => (!named ? days[i] : m.title.length > letters ? `${m.title.slice(0, letters - 1).trim()}…` : m.title);
  const move = (e) => {
    const at = e.clientX - box.current.getBoundingClientRect().left;
    setOver(rows.reduce((b, _, i) => (Math.abs(x(i) - at) < Math.abs(x(b) - at) ? i : b), 0));
  };

  return (
    <div ref={box} className="relative" onPointerMove={move} onPointerLeave={() => setOver(null)}>
      <svg width={wide} height={H} className="block" role="img" aria-label="The six skills after every match, from 0 to 100">
        <rect x={left} y={y(BEST[1])} width={wide - left - right} height={y(BEST[0]) - y(BEST[1])} fill="hsl(var(--best))" opacity="0.13" rx="4" />
        <text x={left + 10} y={y(BEST[1]) + 17} fontSize="12.5" fontWeight="600" fill="hsl(var(--muted-foreground))">the best of the world</text>
        {[25, 50, 75, 100].filter((v) => v > lo).map((v) => (
          <g key={v}>
            <line x1={left} x2={wide - right} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeWidth="1" />
            <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="12" className="tabular-nums" fill="hsl(var(--muted-foreground))">{v}</text>
          </g>
        ))}
        {rows.map((m, i) => (i % every === 0 || i === rows.length - 1) && (
          <text key={m.id} x={x(i)} y={H - 16} textAnchor={i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle'} fontSize="12.5" fill="hsl(var(--muted-foreground))">{under(m, i)}</text>
        ))}
        {over != null && <line x1={x(over)} x2={x(over)} y1={TOP} y2={H - LOW} stroke="hsl(var(--foreground))" strokeOpacity="0.35" />}
        {[...lines].sort((a, b) => (a.name === picked) - (b.name === picked)).map((l) => (
          <g key={l.name} opacity={faint(l.name) ? 0.16 : 1} onClick={() => onPick(picked === l.name ? null : l.name)} className="cursor-pointer">
            <path d={l.at.filter(Boolean).map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('')} fill="none" stroke={colour(l.name)} strokeWidth={picked === l.name ? 3.5 : 2.2} strokeLinejoin="round" strokeLinecap="round" />
            {l.at.map((p, i) => p && <circle key={rows[i].id} cx={p[0]} cy={p[1]} r={over === i || picked === l.name ? 5.5 : 4} fill={colour(l.name)} stroke="hsl(var(--background))" strokeWidth="2" />)}
          </g>
        ))}
        {!small && ends.map((e) => <text key={e.name} x={wide - right + 14} y={e.y + 4.5} fontSize="14" fontWeight="600" opacity={faint(e.name) ? 0.3 : 1} fill="hsl(var(--foreground))">{SKILL[e.name].title}</text>)}
        {!small && ends.map((e) => <path key={e.name} d={`M${e.x + 6},${e.from}L${wide - right + 11},${e.y}`} stroke={colour(e.name)} strokeWidth="1.4" opacity={faint(e.name) ? 0.2 : 0.8} />)}
      </svg>
      {over != null && (
        <div className="pointer-events-none absolute top-2 z-10 w-[218px] rounded-xl border border-border bg-background p-3 shadow-xl" style={{ left: Math.max(0, Math.min(wide - 218, x(over) + (x(over) > wide / 2 ? -232 : 14))) }}>
          <p className="truncate text-[14px] font-bold text-foreground">{rows[over].title}</p>
          <p className="mb-1.5 text-[12.5px] text-muted-foreground">{shortDay(rows[over].date)}</p>
          {lines.map((l) => rows[over].level[l.name] != null && (
            <p key={l.name} className={cn('flex items-center gap-2 text-[14px] leading-6', faint(l.name) ? 'text-muted-foreground' : 'text-foreground')}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: colour(l.name) }} />{SKILL[l.name].title}
              <span className="numbers ml-auto">{rows[over].level[l.name]}</span>
              <span className="w-[62px] text-right text-[12px] text-muted-foreground">{rows[over].skills[l.name] ? `match ${rows[over].skills[l.name].points}` : ''}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
