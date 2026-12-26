import { useState } from 'react';
import { ClipboardList, Star } from 'lucide-react';
import Dialog from '../ui/dialog.jsx';
import { useShares } from '../../lib/useShares.js';
import { cn } from '../../lib/utils.js';

const KINDS = [
  { kind: 'player', icon: Star, title: 'For the player', text: 'Two pages: the match in one sentence, three things to work on with their exercises, and what is good already.' },
  { kind: 'coach', icon: ClipboardList, title: 'For the coach', text: 'Everything: all rallies, the six skills with every number, winners and mistakes, and how exact it is.' },
];

// Which report goes on paper. A PDF cannot carry a video, so it can carry a code: whoever scans it sees the match with all its rallies.
// onPrint({ kind, code }): code is the address behind it, or null.
export default function PdfDialog({ match, onPrint, onClose }) {
  const shares = useShares(match.player.id);
  const [code, setCode] = useState(true);
  const [busy, setBusy] = useState(false);
  const print = async (kind) => {
    setBusy(true);
    let address = null;
    if (code && shares.outside) {
      const share = shares.shares?.find((s) => s.matchId === match.id && s.kind === kind) || (await shares.make({ kind, matchId: match.id }));
      address = share && shares.address(share);
    }
    onPrint({ kind, code: address });
  };
  return (
    <Dialog title="Save as PDF" onClose={onClose} className="max-w-[640px]">
      <div className="p-7">
        <h2 className="display-title pr-10 text-[26px] text-foreground">Who is it for?</h2>
        <div className="mt-5 grid gap-3">
          {KINDS.map(({ kind, icon: Icon, title, text }) => (
            <button key={kind} type="button" disabled={busy || !shares.shares} onClick={() => print(kind)} className="flex items-start gap-4 rounded-2xl border-2 border-border p-5 text-left transition-colors hover:border-brand-ink disabled:opacity-60">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground"><Icon className="h-5 w-5" strokeWidth={2.4} /></span>
              <span><span className="block text-lg font-bold text-foreground">{title}</span><span className="block text-[15px] leading-6 text-muted-foreground">{text}</span></span>
            </button>
          ))}
        </div>
        <label className={cn('mt-5 flex gap-3 text-[15px] leading-6', shares.outside ? 'cursor-pointer text-foreground' : 'text-muted-foreground')}>
          <input type="checkbox" checked={code && shares.outside} disabled={!shares.outside} onChange={(e) => setCode(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[hsl(var(--brand-ink))]" />
          <span>Print a code to scan: it opens this match with the videos of all rallies.{!shares.outside && ' This works once NetCord is online. A video itself does not fit into a PDF.'}</span>
        </label>
      </div>
    </Dialog>
  );
}
