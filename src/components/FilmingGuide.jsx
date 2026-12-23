import { Check, X } from 'lucide-react';
import CourtView, { VIEWS } from './court/CourtView.jsx';
import { cn } from '../lib/utils.js';

const EXAMPLES = [
  { view: 'best', good: true, title: 'High, behind the court', text: 'In the middle, as high as you can. 3 m is great: a balcony, or a tripod on a table.' },
  { view: 'low', title: 'Too low', text: 'The far half gets squeezed together, and the far player hides behind the net.' },
  { view: 'side', title: 'From the side', text: 'Works, but the players overlap and the numbers get rougher.' },
  { view: 'cut', title: 'Court cut off', text: 'What is not in the picture cannot be measured. Step back until all four corners are in.' },
];

// How to film. The pictures are worked out with the real court, not sketched.
export default function FilmingGuide({ className }) {
  return (
    <div className={className}>
      <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
        {EXAMPLES.map((e) => (
          <figure key={e.view}>
            <div className={cn('relative overflow-hidden rounded-xl border-2', e.good ? 'border-brand-ink' : 'border-border')}>
              <CourtView {...VIEWS[e.view]} className="block w-full" label={e.title} />
              <span className={cn('absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full', e.good ? 'bg-brand text-brand-foreground' : 'bg-background text-muted-foreground')}>
                {e.good ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
            </div>
            <figcaption className="mt-2.5">
              <span className="block text-base font-bold text-foreground">{e.title}</span>
              <span className="mt-0.5 block text-sm leading-[22px] text-muted-foreground">{e.text}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-6 max-w-3xl text-[15px] leading-6 text-muted-foreground">
        <span className="font-semibold text-foreground">And: </span>
        hold the phone sideways, put it on something that does not move, and film with 60 pictures a second if your phone can (Settings, Camera, Record video).
        Singles only for now.
      </p>
    </div>
  );
}
