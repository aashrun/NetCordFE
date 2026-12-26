import { useState } from 'react';
import { Check, ClipboardList, Copy, MessageCircle, Star, Trash2 } from 'lucide-react';
import QrCode from './QrCode.jsx';
import Dialog from '../ui/dialog.jsx';
import { Button } from '../ui/button.jsx';
import { useShares } from '../../lib/useShares.js';
import { cn } from '../../lib/utils.js';
import { day, plural } from '../../lib/words.js';

const PARTS = [
  ['rallies', 'The rallies with video'], ['skills', 'The six skills with numbers'], ['body', 'Their body in 3D'], ['game', 'Winners, mistakes and tempo'],
];

function Choice({ icon: Icon, title, text, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex items-start gap-4 rounded-2xl border-2 border-border p-5 text-left transition-colors hover:border-brand-ink">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground"><Icon className="h-5 w-5" strokeWidth={2.4} /></span>
      <span><span className="block text-lg font-bold text-foreground">{title}</span><span className="block text-[15px] leading-6 text-muted-foreground">{text}</span></span>
    </button>
  );
}

// One link: the code to scan, copy, send, and what the person sees.
function Link({ share, shares, about }) {
  const [copied, setCopied] = useState(false);
  const address = shares.address(share);
  const player = share.kind === 'player';
  const copy = async () => { await navigator.clipboard.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const turn = (part) => shares.change(share.id, share.parts.includes(part) ? share.parts.filter((p) => p !== part) : [...share.parts, part]);
  return (
    <div className="grid gap-6 rounded-2xl border border-border p-5 sm:grid-cols-[168px_minmax(0,1fr)]">
      <QrCode text={address} className="rounded-lg border border-border max-sm:mx-auto" />
      <div className="min-w-0">
        <p className="text-lg font-bold text-foreground">{player ? 'For the player' : 'For a coach'}</p>
        <p className="text-[14px] text-muted-foreground">{share.seen ? `Opened ${plural(share.seen, 'time')}, last ${day(share.seenAt).toLowerCase()}` : 'Not opened yet'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button className="h-10 rounded-full px-5" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy the link'}</Button>
          <Button asChild variant="outline" className="h-10 rounded-full px-5"><a href={`https://wa.me/?text=${encodeURIComponent(`${about}: ${address}`)}`} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
          <Button variant="ghost" className="h-10 rounded-full px-4 text-danger" onClick={() => window.confirm('Take this link back? Whoever has it cannot open it any more.') && shares.remove(share.id)}><Trash2 /> Take it back</Button>
        </div>
        {player && (
          <fieldset className="mt-4">
            <legend className="text-[14px] text-muted-foreground">They see the three things to work on. Show them also:</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PARTS.map(([key, label]) => {
                const on = share.parts.includes(key);
                return <button key={key} type="button" aria-pressed={on} onClick={() => turn(key)} className={cn('flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold', on ? 'border-brand-ink bg-brand-subtle text-brand-subtle-foreground' : 'border-border text-muted-foreground hover:text-foreground')}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}{label}</button>;
              })}
            </div>
          </fieldset>
        )}
      </div>
    </div>
  );
}

// Send a match, or everything about a player, to somebody without an account. match: only this one; without it, all of them;
// onCheck: look at the strokes that are not sure first (null: there are none).
export default function ShareDialog({ player, match = null, onCheck = null, onClose }) {
  const shares = useShares(player.id);
  const here = (shares.shares || []).filter((s) => (s.matchId || null) === (match?.id || null));
  const about = match ? match.title : `NetCord, ${player.name}`;
  const make = (kind) => shares.make({ kind, matchId: match?.id || null });
  return (
    <Dialog title="Share" onClose={onClose} className="max-w-[760px]">
      <div className="p-7">
        <h2 className="display-title pr-10 text-[26px] text-foreground">{match ? 'Share this match' : `A page for ${player.name}`}</h2>
        <p className="mt-2 max-w-xl text-[15px] leading-6 text-muted-foreground">A private link. It opens on any phone, without an account and without a password, and you can take it back at any time.</p>
        {onCheck && (
          <p className="mt-4 text-[15px] leading-6 text-foreground">
            Before you send it: NetCord is not sure about {plural(match.report.check.open, 'stroke')}. <button type="button" onClick={onCheck} className="font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground">Check the first dozen</button>
          </p>
        )}
        {!shares.outside && here.length > 0 && <p className="mt-4 rounded-lg bg-warning-subtle px-4 py-3 text-[15px] leading-6 text-foreground">NetCord runs only on this computer at the moment, so the link opens only here. Once NetCord is online, links work everywhere.</p>}
        {shares.error && <p className="mt-4 text-[15px] text-danger" role="alert">{shares.error}</p>}
        <div className="mt-6 grid gap-4">
          {here.map((s) => <Link key={s.id} share={s} shares={shares} about={about} />)}
          <div className="grid gap-3 sm:grid-cols-2">
            {!here.some((s) => s.kind === 'player') && <Choice icon={Star} title="For the player" text="Short and simple. You choose what they see." onClick={() => make('player')} />}
            {!here.some((s) => s.kind === 'coach') && <Choice icon={ClipboardList} title="For a coach" text="The whole report with every number." onClick={() => make('coach')} />}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
