import { Eye, User, UserPlus } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Choice } from '../StepFrame.jsx';
import PlayerChip from './PlayerChip.jsx';
import { firstName } from '../../lib/words.js';

// Is the player they pointed at one of their own, or somebody they want to study?
//   subject: 'self' | 'other'; playerId: whose report it is, or who it is for; label: the name of somebody else
export default function WhoIsThat({ players, academy, own, subject, playerId, label, onSubject, onPlayer, onLabel, onDone }) {
  const ready = subject === 'other' ? label.trim() && playerId : subject === 'self' && playerId;
  return (
    <div className="grid max-w-2xl gap-3">
      {academy ? (
        <Choice icon={User} title="One of my players" text="Their report, and their progress over time" selected={subject === 'self'} onClick={() => onSubject('self')} />
      ) : (
        <Choice icon={User} title={`That is me${own ? `, ${firstName(own.name)}` : ''}`} text="Your report, and your progress over time" selected={subject === 'self'} onClick={() => { onSubject('self'); onDone(); }} />
      )}
      {academy && subject === 'self' && (
        <div className="rise mb-2 flex flex-wrap gap-2 pl-1 pt-1">
          {players.map((p) => <PlayerChip key={p.id} player={p} selected={playerId === p.id} onClick={() => { onPlayer(p.id); onDone(); }} />)}
        </div>
      )}
      <Choice icon={Eye} title="Somebody we want to study" text={academy ? 'An opponent of one of your players' : 'An opponent, or a player you like to watch'} selected={subject === 'other'} onClick={() => onSubject('other')} />
      {subject === 'other' && (
        <form className="rise grid gap-4 pl-1 pt-1" onSubmit={(e) => { e.preventDefault(); if (ready) onDone(); }}>
          <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
            What is their name?
            <Input autoFocus value={label} onChange={(e) => onLabel(e.target.value)} placeholder="Rohan" className="max-w-sm" />
          </label>
          {academy && players.length > 1 && (
            <div className="grid gap-2">
              <span className="text-[15px] font-semibold text-foreground">Who are you studying them for?</span>
              <div className="flex flex-wrap gap-2">
                {players.map((p) => <PlayerChip key={p.id} player={p} selected={playerId === p.id} onClick={() => onPlayer(p.id)} />)}
              </div>
            </div>
          )}
          <Button type="submit" size="xl" className="w-fit" disabled={!ready}>Continue</Button>
        </form>
      )}
      {academy && players.length === 0 && (
        <p className="text-[15px] text-muted-foreground"><UserPlus className="mr-1.5 inline h-4 w-4" />Add a player first, on the page “Players”.</p>
      )}
    </div>
  );
}
