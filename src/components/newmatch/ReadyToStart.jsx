import { Film, User } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { fileSize } from '../../lib/videoFile.js';
import { howLong, isoDay } from '../../lib/words.js';

// Everything once more before it starts, and a name for the match. about: the name of the player, side: where they stand
export default function ReadyToStart({ file, duration, about, side, title, onTitle, day, onDay, quick, onQuick, error, onStart }) {
  return (
    <form className="grid max-w-2xl gap-6" onSubmit={(e) => { e.preventDefault(); onStart(); }}>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_190px]">
        <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
          Name of the match
          <Input value={title} onChange={(e) => onTitle(e.target.value)} className="h-12 text-lg font-semibold" maxLength={120} />
        </label>
        <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
          Played on
          <Input type="date" value={day} max={isoDay(new Date())} onChange={(e) => onDay(e.target.value)} className="h-12 text-lg" />
        </label>
      </div>
      <dl className="grid gap-3 border-y border-border py-5 text-base sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <Film className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate"><span className="text-foreground">{duration ? `${howLong(duration)} of video` : file.name}</span> <span className="text-muted-foreground">· {fileSize(file.size)}</span></span>
        </div>
        <div className="flex items-center gap-3">
          <User className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate"><span className="text-foreground">{about}</span> <span className="text-muted-foreground">· {side === 'far' ? 'further away' : 'closer to the camera'}</span></span>
        </div>
      </dl>
      {error && <p className="rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
      <div>
        <Button type="submit" size="xl" className="px-10">Start reading</Button>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
          Half an hour of video takes about 40 minutes to read, and longer when this computer is busy with other things. You do not have to wait here.
        </p>
      </div>
      <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[15px] text-muted-foreground">
        <input type="checkbox" checked={quick} onChange={(e) => onQuick(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-ink))]" />
        Only the first few seconds, to try it out
      </label>
    </form>
  );
}
