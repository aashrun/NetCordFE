import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '../ui/button.jsx';

// The three dots: what is seldom needed. items: [{ label, text, icon, danger, onClick }]
export default function MatchMenu({ items }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current?.contains(e.target))) setOpen(false); };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" aria-label="More" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MoreHorizontal />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-[290px] overflow-hidden rounded-xl border border-border bg-background p-1.5 shadow-2xl max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto max-sm:z-50 max-sm:w-auto">
          {items.map(({ label, text, icon: Icon, danger, onClick }) => (
            <button
              key={label} type="button" role="menuitem"
              onClick={() => { setOpen(false); onClick(); }}
              className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted"
            >
              <Icon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${danger ? 'text-danger' : 'text-muted-foreground'}`} />
              <span>
                <span className={`block text-[15px] font-semibold ${danger ? 'text-danger' : 'text-foreground'}`}>{label}</span>
                {text && <span className="block text-[13px] leading-5 text-muted-foreground">{text}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
