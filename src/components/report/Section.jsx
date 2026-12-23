import { cn } from '../../lib/utils.js';

// One part of the report: a double court line, a title, one sentence, the content.
export default function Section({ title, sub, children, className, id }) {
  return (
    <section id={id} className={cn('mt-14 print:mt-7', className)}>
      <div className="keep-with-next">
        <div className="tramline mb-5 print:mb-3" />
        <div className="mb-6 max-w-2xl print:mb-3">
          <h2 className="display-title text-[26px] text-foreground print:text-xl">{title}</h2>
          {sub && <p className="mt-2 text-[15px] leading-6 text-muted-foreground print:mt-1 print:text-sm print:leading-5">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
