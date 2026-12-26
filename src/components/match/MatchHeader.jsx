import Logo from '../Logo.jsx';
import QrCode from '../share/QrCode.jsx';
import { fullDate, howLong, matchPeople, playedOn } from '../../lib/words.js';

// The name of the match, whose it is and when it was; on paper with the logo above it, and a code that opens the match with its
// videos (code: the address). children: what can be done with it.
export default function MatchHeader({ match, code, children }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-start sm:justify-between print:mb-6 print:flex-row print:items-start print:justify-between">
      <div className="min-w-0">
        <Logo className="mb-4 hidden h-14 w-auto print:block" />
        <h1 className="line-clamp-2 text-xl font-bold leading-7 text-foreground sm:text-2xl sm:leading-8">{match.title}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {[matchPeople(match), fullDate(playedOn(match)), match.meta?.duration_sec && `${howLong(match.meta.duration_sec)} of video`].filter(Boolean).join(' · ')}
        </p>
      </div>
      {code && (
        <div className="hidden shrink-0 items-center gap-3 print:flex">
          <p className="w-[92px] text-right text-[11px] font-semibold leading-4 text-foreground">Scan this to watch the rallies</p>
          <QrCode text={code} size={84} />
        </div>
      )}
      {children}
    </header>
  );
}
