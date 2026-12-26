import Ring from './Ring.jsx';
import Section from '../report/Section.jsx';
import { SKILL, SKILLS, TONE, grade } from '../../lib/skills.js';

const LESS = { endurance: 'needs a longer match', grip: 'see where' };

// The six skills at a glance. Tap one to see what is behind it.
export default function SixSkills({ skills, names, onOpen }) {
  const self = names.you === 'You';
  return (
    <Section title="Six skills" sub={`How ${self ? 'you move and hit, not how strong a player you are' : 'the body moves and hits, not how strong the player is'}. The notch on every ring is the middle of ${skills.best ? `${skills.best.players} of ` : ''}the world’s best.`}>
      <ul className="keep-together grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6 print:grid-cols-6 print:gap-1">
        {SKILLS.map((name) => {
          const s = skills.you?.skills?.[name];
          const g = grade(s?.points);
          return (
            <li key={name}>
              <button type="button" onClick={() => onOpen(name)} aria-label={`${SKILL[name].title}: ${s?.points ?? ''} ${g.word}. ${self ? 'Your' : `${names.you}:`} details`} className="flex h-full w-full flex-col items-center rounded-2xl bg-background px-2 pb-4 pt-5 text-center outline-none transition-shadow hover:ring-2 hover:ring-brand-ink focus-visible:ring-2 focus-visible:ring-ring print:p-0">
                <Ring points={s?.points} size={92} />
                <span className="mt-1.5 text-[16px] font-bold text-foreground print:text-xs">{SKILL[name].title}</span>
                <span className={`text-[14px] font-semibold print:text-[10px] ${TONE[g.tone].text}`}>{s?.points == null ? LESS[name] || 'not seen enough' : g.word}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
