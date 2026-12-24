import { fileSize } from '../../lib/videoFile.js';

// While the video is on its way. share: how much of it has arrived, 0 to 1
export default function Sending({ share, bytes, onStop }) {
  const pct = Math.round(share * 100);
  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-20">
      <p className="display-title text-[34px] text-foreground sm:text-[46px]">{pct < 100 ? 'Sending your video' : 'Almost there'}</p>
      <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
        {pct < 100 ? 'Please keep this page open until it has arrived. After that you can close it.' : 'The video has arrived. We are getting it ready.'}
      </p>
      <div className="mt-10 h-3 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      <div className="mt-3 flex items-center justify-between text-[15px] text-muted-foreground">
        <span className="tabular-nums">{pct}% of {fileSize(bytes)}</span>
        {pct < 100 && <button type="button" className="font-semibold hover:text-foreground" onClick={onStop}>Stop</button>}
      </div>
    </div>
  );
}
