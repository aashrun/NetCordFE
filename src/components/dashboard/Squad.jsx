import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react';
import { SKILL, SKILLS, TONE, grade } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';
import { day, initials, plural } from '../../lib/words.js';

// One skill of one player: how full the bar is, and in which colour, can be read across the hall.
function Cell({ skill }) {
  const g = grade(skill?.points);
  if (!skill) return <span className="text-[15px] text-muted-foreground">–</span>;
  return (
    <span className="block" title={g.word}>
      <span className="numbers flex items-center gap-1 text-[17px] leading-none text-foreground">
        {skill.points}
        {skill.way > 0 && <ArrowUp className="h-3.5 w-3.5 text-success" strokeWidth={3} aria-label="better" />}
        {skill.way < 0 && <ArrowDown className="h-3.5 w-3.5 text-danger" strokeWidth={3} aria-label="worse" />}
      </span>
      <span className="mt-1.5 block h-1.5 w-full max-w-[72px] overflow-hidden rounded-full bg-foreground/10"><span className={cn('block h-full rounded-full', TONE[g.tone].bg)} style={{ width: `${skill.points}%` }} /></span>
    </span>
  );
}

function Player({ p }) {
  return (
    <span className="flex min-w-0 items-center gap-3.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-[15px] font-bold text-brand-subtle-foreground">{initials(p.name)}</span>
      <span className="min-w-0">
        <span className="block truncate text-[17px] font-bold leading-6 text-foreground">{p.name}</span>
        <span className="block truncate text-[14px] leading-5 text-muted-foreground">{p.matches ? `${plural(p.matches, 'match', 'matches')}, ${day(p.last.date).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())}` : p.reading ? `${plural(p.reading, 'match', 'matches')} being read` : p.older ? plural(p.older, 'older match', 'older matches') : 'No match yet'}</span>
      </span>
    </span>
  );
}

// All players of an academy next to each other: the six skills, where they are going, and what each one works on.
export default function Squad({ board }) {
  const columns = 'xl:grid-cols-[minmax(200px,1.5fr)_repeat(6,minmax(64px,0.62fr))_minmax(150px,1fr)_24px]';
  return (
    <div>
      <div className={cn('hidden gap-4 px-5 pb-2.5 text-[14px] text-muted-foreground xl:grid', columns)} aria-hidden="true">
        <span>Player</span>{SKILLS.map((s) => <span key={s}>{SKILL[s].title}</span>)}<span>Works on</span><span />
      </div>
      <ul className="grid gap-2.5">
        {board.map((p) => (
          <li key={p.id}>
            <Link to={`/players/${p.id}`} className={cn('group grid items-center gap-4 rounded-2xl bg-background p-5 outline-none transition-shadow hover:ring-2 hover:ring-brand-ink focus-visible:ring-2 focus-visible:ring-ring', columns)}>
              <Player p={p} />
              {p.sure.matches > 0 ? (
                <span className="grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-6 xl:contents">
                  {SKILLS.map((s) => <span key={s} className="min-w-0"><span className="mb-1 block truncate text-[13px] text-muted-foreground xl:hidden">{SKILL[s].title}</span><Cell skill={p.skills[s]} /></span>)}
                </span>
              ) : <span className="text-[15px] text-muted-foreground xl:col-span-6">{p.matches ? 'The six skills are not measured yet. Open a match and press “Work it out”.' : p.reading ? 'The six skills come when the video is read.' : p.older ? 'Read by an older version. Open a match and choose “Read it again”.' : 'Add a match to see the six skills.'}</span>}
              <span className="min-w-0 text-[15px] font-semibold leading-5 text-foreground">{p.focus && <><span className="mr-1.5 font-normal text-muted-foreground xl:hidden">Works on</span>{p.focus.title}{p.days > 0 && <span className="block text-[13px] font-normal text-muted-foreground">trained on {plural(p.days, 'day')}</span>}</>}</span>
              <ArrowRight className="hidden h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 xl:block" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
