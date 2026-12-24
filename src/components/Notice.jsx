// Something the person should know before they go on, with what they can do about it.
export default function Notice({ title, text, children }) {
  return (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border border-warning/60 bg-warning-subtle/50 px-6 py-5 print:hidden">
      <div className="max-w-2xl">
        <p className="text-lg font-bold text-foreground">{title}</p>
        <p className="mt-1 text-[15px] leading-6 text-foreground/80">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
