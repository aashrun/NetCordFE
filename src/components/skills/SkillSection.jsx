import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import MeasureRow from './MeasureRow.jsx';
import Ring from './Ring.jsx';
import { SKILL, TONE, grade } from '../../lib/skills.js';

const FIRST = 4;              // measures that are open from the start: the ones with most to win

// One of the six skills: the ring, a word, and every measure behind it.
export default function SkillSection({ name, skill, onSee, children, word, note }) {
  const [all, setAll] = useState(false);
  const rows = [...(skill?.rows || [])].sort((a, b) => (a.points ?? 100) - (b.points ?? 100));
  const g = grade(skill?.points);
  return (
    <section id={`skill-${name}`} className="mt-12 scroll-mt-24 first:mt-0 print:mt-6">
      <div className="keep-with-next flex items-center gap-5 pb-4">
        <Ring points={skill?.points} size={92} />
        <div className="min-w-0">
          <h3 className="display-title text-[26px] text-foreground print:text-lg">{SKILL[name].title}</h3>
          <p className="mt-1 text-[15px] leading-6 text-muted-foreground print:text-xs"><span className={`font-bold ${TONE[g.tone].text}`}>{word || g.word}</span> · {SKILL[name].text}</p>
          {note && <p className="mt-1 text-[15px] leading-6 text-foreground/85 print:text-xs">{note}</p>}
        </div>
      </div>
      {children}
      {rows.length > 0 && (
        <ul className="border-b border-border">
          {rows.map((r, i) => <div key={r.key} className={!all && i >= FIRST ? 'hidden print:block' : undefined}><MeasureRow row={r} onSee={onSee} /></div>)}
        </ul>
      )}
      {!all && rows.length > FIRST + 1 && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 flex items-center gap-1.5 text-[15px] font-semibold text-muted-foreground hover:text-foreground print:hidden">
          <ChevronDown className="h-4 w-4" /> Show all {rows.length}
        </button>
      )}
    </section>
  );
}
