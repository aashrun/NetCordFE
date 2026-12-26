import { useState } from 'react';
import PlayerSwitch from '../insight/PlayerSwitch.jsx';
import GripCourt from './GripCourt.jsx';
import SkillSection from './SkillSection.jsx';
import Tired from './Tired.jsx';
import WaitCourt from './WaitCourt.jsx';
import { SKILLS } from '../../lib/skills.js';
import { inSentence } from '../../lib/words.js';

// The six skills one by one. see: opens the strokes behind a number (body/SeeStroke.jsx).
export default function BodyTab({ names, skills, see }) {
  const [who, setWho] = useState('you');
  const player = skills[who];
  const own = who === 'you' && names.you === 'You';
  const show = (row) => see({ who, measure: row.key, title: row.name, say: own ? row.say : row.what, events: (row.worst?.length ? row.worst : row.best) || [] });
  const grips = (spot, hand) => see({
    who, measure: null, title: hand === 'forehand' ? 'Forehand' : 'Backhand', say: null,
    events: (player.skills.grip?.strokes || []).filter((s) => s.spot === spot && s.hand === hand),
  });
  // sentences that begin with "You" only fit the one the report is written for
  const mine = (skill) => (own ? skill : skill && { ...skill, rows: (skill.rows || []).map((r) => ({ ...r, say: null })) });
  return (
    <div className="mt-10 print:mt-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-background px-5 py-3.5 print:mb-4 print:px-0 print:py-0">
        <p className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[15px] text-foreground/85 print:text-xs">
          <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-full bg-success" />{own ? 'You' : inSentence(who, names).replace(/^the/, 'The')}</span>
          <span className="flex items-center gap-2"><span className="h-3.5 w-8 rounded-[4px] bg-best/70" />The best of the world{skills.best ? ` (${skills.best.players} players)` : ''}</span>
          <span className="text-muted-foreground">Further to the right is better. Green is good, orange and red are to be worked on.</span>
        </p>
        <PlayerSwitch who={who} onChange={setWho} names={names} label="Whose body" />
      </div>
      {SKILLS.map((name) => {
        const skill = player?.skills?.[name];
        if (!skill) return null;
        if (name === 'grip') return <SkillSection key={name} name={name} skill={mine(skill)} onSee={show} word={skill.points == null ? 'Where you use which side' : null}>{skill.spots && <GripCourt key={who} grip={skill} onSee={grips} />}</SkillSection>;
        if (name === 'endurance') return <SkillSection key={name} name={name} skill={{ ...skill, rows: [] }} onSee={show}><Tired skill={skill} /></SkillSection>;
        const waits = (spots, say) => see({ who, measure: 'foot_back', title: 'Back in place', say, events: spots });
        return (
          <SkillSection key={`${name}-${who}`} name={name} skill={mine(skill)} onSee={show}>
            {skill.places?.length > 0 && <WaitCourt places={skill.places} own={own} onSee={waits} />}
          </SkillSection>
        );
      })}
    </div>
  );
}
