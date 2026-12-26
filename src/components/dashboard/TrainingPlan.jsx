import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, Dumbbell, Pencil, Play, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { useAccess } from '../../lib/access.jsx';
import { choosePlan } from '../../lib/api.js';
import { toldOf, toldRange } from '../../lib/skills.js';
import { cn } from '../../lib/utils.js';
import { isoDay, plural } from '../../lib/words.js';

const STATE = {
  better: { text: 'Getting better', look: 'text-success', icon: TrendingUp },
  worse: { text: 'Not better yet', look: 'text-warning', icon: TrendingDown },
  same: { text: 'About the same', look: 'text-muted-foreground', icon: null },
  waiting: { text: null },
};

// The last seven days as dots: full when it was trained.
function Week({ days }) {
  const now = new Date();
  return (
    <span className="flex items-center gap-1" aria-label={`Trained on ${plural(days.length, 'day')}`}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() - (6 - i));
        const key = isoDay(d);
        return <span key={key} title={d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} className={cn('h-2.5 w-2.5 rounded-full', days.includes(key) ? 'bg-brand-ink' : 'bg-foreground/15')} />;
      })}
    </span>
  );
}

function Item({ item, n, playerId, onChange }) {
  const { matchPath, tickPlan } = useAccess();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(n === 1);
  const day = isoDay(new Date());
  const done = item.days.includes(day);
  const s = STATE[item.state] || STATE.waiting;
  const m = item.measure;
  const [number, where] = m ? toldOf(item.key, m.value, m.unit, m.digits) : [];
  const tick = async () => {
    setBusy(true);
    setError(null);
    try { onChange(await tickPlan(playerId, item.key, day, !done)); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <li className="keep-together border-t border-border py-5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3.5">
        <span className="numbers flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-[15px] text-brand-foreground">{n}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[19px] font-bold leading-8 text-foreground">{item.title}</h3>
            {item.match && item.proof > 0 && (
              <Link to={`${matchPath(item.match)}?see=${item.key}`} aria-label={`See it: ${item.title}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-foreground hover:border-foreground print:hidden"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" /></Link>
            )}
          </div>
          {m && (
            <p className="text-[14px] text-muted-foreground">
              <span className="numbers text-foreground">{number}</span>{where && ` ${where}`} now, the best {toldRange(item.key, m)}
              {s.text && <span className={cn('ml-2 inline-flex items-center gap-1 font-semibold', s.look)}>{s.icon && <s.icon className="h-4 w-4" />}{s.text}</span>}
            </p>
          )}
          {item.seen?.of > 1 && <p className="text-[14px] text-muted-foreground">Found in {item.seen.in === item.seen.of ? (item.seen.of === 2 ? 'both' : `all ${item.seen.of}`) : `${item.seen.in} of ${item.seen.of}`} matches</p>}
          {item.exercise && (
            <div className="mt-2.5">
              <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group flex w-full items-center gap-2 text-left text-[15px] font-bold text-foreground">
                <Dumbbell className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={2.4} />
                <span className="min-w-0 flex-1">{item.exercise.title}<span className="font-normal text-muted-foreground">, {item.exercise.much}</span></span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:text-foreground', open && 'rotate-180')} />
              </button>
              {open && <p className="mt-1.5 text-[15px] leading-6 text-foreground/85">{item.exercise.how}{item.exercise.with === 'partner' && <span className="ml-1.5 inline-flex items-center gap-1 text-muted-foreground"><Users className="h-3.5 w-3.5" /> with a partner</span>}</p>}
            </div>
          )}
          <div className="mt-3 flex items-center gap-3.5 print:hidden">
            <button
              type="button" disabled={busy} aria-pressed={done} onClick={tick}
              className={cn('flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-colors', done ? 'bg-brand text-brand-foreground' : 'border border-border text-foreground hover:border-foreground')}
            >
              <Check className="h-4 w-4" strokeWidth={3} />{done ? 'Done today' : 'I did it today'}
            </button>
            <Week days={item.days} />
          </div>
          {error && <p className="mt-2 text-[14px] text-danger" role="alert">{error}</p>}
        </div>
      </div>
    </li>
  );
}

// The coach picks up to three things out of everything that was found.
function Choose({ plan, onSave, onCancel }) {
  const all = [...plan.items.map(({ key, title }) => ({ key, title })), ...plan.others];
  const [keys, setKeys] = useState(plan.items.map((i) => i.key));
  const [error, setError] = useState(null);
  const save = (what) => onSave(what).catch((e) => setError(e.message));
  const turn = (key) => setKeys((k) => (k.includes(key) ? k.filter((x) => x !== key) : k.length < 3 ? [...k, key] : k));
  return (
    <div>
      <p className="text-[15px] leading-6 text-muted-foreground">Pick up to three. NetCord watches them in the next matches.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {all.map((f) => (
          <li key={f.key}>
            <button
              type="button" aria-pressed={keys.includes(f.key)} onClick={() => turn(f.key)}
              className={cn('flex h-10 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold transition-colors', keys.includes(f.key) ? 'border-brand-ink bg-brand-subtle text-brand-subtle-foreground' : 'border-border text-foreground hover:border-foreground/60')}
            >
              {keys.includes(f.key) && <Check className="h-4 w-4" strokeWidth={3} />}{f.title}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button className="h-10 rounded-full px-5 text-[15px]" disabled={!keys.length} onClick={() => save(keys)}>Use these</Button>
        <Button variant="outline" className="h-10 rounded-full px-5 text-[15px]" onClick={() => save(null)}>Let NetCord choose</Button>
        <Button variant="ghost" className="h-10 rounded-full px-4 text-[15px]" onClick={onCancel}>Cancel</Button>
      </div>
      {error && <p className="mt-3 text-[14px] text-danger" role="alert">{error}</p>}
    </div>
  );
}

// Three things to work on, with their exercises, and the days they were done.
export default function TrainingPlan({ plan, player, onChange }) {
  const { owner } = useAccess();
  const [choosing, setChoosing] = useState(false);
  if (!plan.items.length) return null;
  const save = async (keys) => { onChange(await choosePlan(player.id, keys)); setChoosing(false); };
  return (
    <section className="rounded-2xl bg-background p-6 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="display-title text-[22px] text-foreground">Work on this</h2>
        {owner && !choosing && <button type="button" onClick={() => setChoosing(true)} className="flex items-center gap-1.5 text-[14px] font-semibold text-muted-foreground hover:text-foreground print:hidden"><Pencil className="h-3.5 w-3.5" /> Change</button>}
      </div>
      {choosing ? <Choose plan={plan} onSave={save} onCancel={() => setChoosing(false)} /> : (
        <ol>{plan.items.map((i, k) => <Item key={i.key} item={i} n={k + 1} playerId={player.id} onChange={onChange} />)}</ol>
      )}
      {plan.done.length > 0 && !choosing && (
        <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-4 text-[14px] text-muted-foreground"><Check className="h-4 w-4 text-success" strokeWidth={3} /> Reached: {plan.done.map((d) => d.title).join(', ')}</p>
      )}
    </section>
  );
}
