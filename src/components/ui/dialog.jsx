import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

// A page over the page. The browser keeps the keyboard inside and closes it with Escape.
export default function Dialog({ onClose, title, children, className }) {
  const box = useRef(null);
  useEffect(() => {
    const d = box.current;
    if (!d.open) d.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);
  return (
    <dialog
      ref={box} aria-label={title} onClose={onClose} onCancel={onClose}
      onPointerDown={(e) => { if (e.target === box.current) onClose(); }}
      className={cn('m-auto max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[1120px] overflow-y-auto rounded-2xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70 print:hidden', className)}
    >
      <button
        type="button" onClick={onClose} aria-label="Close"
        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="h-5 w-5" />
      </button>
      {children}
    </dialog>
  );
}
