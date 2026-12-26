import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import SkillLines from './SkillLines.jsx';
import Ring from '../skills/Ring.jsx';
import { SKILL, SKILLS, TONE, grade } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';
import { plural } from '../../lib/words.js';

const SURE = ['', 'A first picture', 'Getting surer', 'Getting surer', 'Nearly sure'];

// The six skills now, and how they got there. Tapping one makes its line stand out.
export default function SkillsCard({ progress, self }) {
  const [picked, setPicked] = useState(null);
  const { skills, sure, matches } = progress;
  const lines = matches.filter((m) => m.level).length >= 2;
  return (
    <section className="min-w-0 rounded-2xl bg-background p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div>
          <h2 className="display-title text-[22px] text-foreground">Six skills</h2>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {picked ? SKILL[picked].text : `How ${self ? 'you move and hit, not how strong a player you are' : 'the body moves and hits, not how strong the player is'}. ${lines ? 'Tap a skill to follow it.' : `From the second match on you see here how ${self ? 'you change' : 'they change'}.`}`}
          </p>
        </div>
        <p className="flex items-center gap-2.5 text-[14px] text-muted-foreground" title="The more matches, the surer these numbers are">
          <span className="flex gap-1" aria-hidden="true">{Array.from({ length: sure.of }, (_, i) => <span key={i} className={cn('h-2 w-4 rounded-full', i < sure.matches ? 'bg-brand-ink' : 'bg-foreground/15')} />)}</span>
          {sure.matches >= sure.of ? `Sure: ${plural(sure.matches, 'match', 'matches')}` : `${SURE[sure.matches] || ''}: ${sure.matches} of ${sure.of} matches`}
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SKILLS.map((name) => {
          const { now, change } = skills[name] || {};
          const g = grade(now?.points);
          return (
            <li key={name}>
              <button
                type="button" disabled={!lines || !now} aria-pressed={picked === name} onClick={() => setPicked(picked === name ? null : name)}
                className={cn('flex h-full w-full items-center gap-1.5 rounded-xl border px-2 py-2.5 text-left sm:gap-3 sm:px-3 transition-colors disabled:cursor-default', picked === name ? 'border-foreground bg-muted' : 'border-border enabled:hover:border-foreground/50', !lines && 'border-transparent px-0')}
              >
                {lines ? <span className="h-7 w-1.5 shrink-0 rounded-full sm:h-8" style={{ background: `var(--line-${name})` }} /> : <Ring points={now?.points} size={64} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold leading-5 text-foreground sm:text-[15px]">{SKILL[name].title}</span>
                  <span className={cn('truncate text-[13px] font-semibold leading-5', TONE[g.tone].text, lines ? 'hidden sm:block' : 'block')}>{now ? g.word : 'not enough yet'}</span>
                </span>
                {lines && (
                  <span className="numbers flex shrink-0 items-center gap-0.5 text-[20px] text-foreground sm:gap-1 sm:text-[22px]">
                    {change?.way > 0 && <ArrowUp className="h-4 w-4 text-success" strokeWidth={3} aria-label="better" />}
                    {change?.way < 0 && <ArrowDown className="h-4 w-4 text-danger" strokeWidth={3} aria-label="worse" />}
                    {now?.points ?? '–'}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {lines && <div className="mt-6"><SkillLines matches={matches} picked={picked} onPick={setPicked} /></div>}
    </section>
  );
}
