import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Check, Circle, Plus, User, Users, X } from 'lucide-react';
import LogoutButton from '../auth/LogoutButton.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input } from '../components/ui/input.jsx';
import { Badge } from '../components/ui/badge.jsx';
import { cn } from '../lib/utils.js';
import { submitOnboarding } from '../lib/api.js';
import { useAccount } from '../lib/account.jsx';

const PERSONAS = [
  {
    type: 'academy',
    icon: Building2,
    title: 'Organization / academy',
    eyebrow: 'Roster workspace',
    desc: 'Manage a player roster and document match metrics across the academy.',
  },
  {
    type: 'individual',
    icon: User,
    title: 'Individual player',
    eyebrow: 'Personal film room',
    desc: 'Keep uploads, weaknesses, and progress tied to your own player profile.',
  },
];

function initialsFor(name, fallback = 'NC') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) || fallback).toUpperCase();
}

function BrandMark() {
  return (
    <img
      src="/NetCord-Logo.png"
      alt="NetCord"
      className="h-24 w-[300px] max-w-[72vw] object-contain sm:h-28 sm:w-[340px]"
    />
  );
}

function CourtLines() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute left-[7%] right-[7%] top-28 h-px bg-border/70" />
      <div className="absolute bottom-24 left-[7%] right-[7%] h-px bg-border/60" />
      <div className="absolute bottom-24 top-28 left-[18%] w-px bg-border/50" />
      <div className="absolute bottom-24 top-28 right-[18%] w-px bg-border/50" />
      <div className="absolute bottom-24 top-28 left-1/2 w-px bg-brand/30" />
    </div>
  );
}

function PersonaOption({ persona, selected, onClick, index }) {
  const Icon = persona.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group grid w-full grid-cols-[40px_1fr_auto] items-start gap-3 rounded-lg border p-4 text-left transition-all',
        selected
          ? 'border-brand bg-brand-subtle/45 shadow-[inset_5px_0_0_hsl(var(--brand))]'
          : 'border-border bg-background hover:border-brand/60 hover:bg-muted/60'
      )}
    >
      <span
        className={cn(
          'mono-label flex h-9 w-9 items-center justify-center rounded-md border',
          selected ? 'border-brand bg-brand text-brand-foreground' : 'border-border bg-surface text-muted-foreground'
        )}
      >
        0{index + 1}
      </span>
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Icon className={cn('h-4 w-4', selected ? 'text-brand' : 'text-muted-foreground')} />
          <span className="mono-label text-muted-foreground">{persona.eyebrow}</span>
        </div>
        <div className="display-title text-2xl text-foreground">{persona.title}</div>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{persona.desc}</p>
      </div>
      <span
        className={cn(
          'mt-1 flex h-7 w-7 items-center justify-center rounded-full border transition-colors',
          selected ? 'border-brand bg-brand text-brand-foreground' : 'border-border text-muted-foreground'
        )}
      >
        {selected ? <Check className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
      </span>
    </button>
  );
}

function WorkspaceSummary({ isAcademy, name, roster, handedness }) {
  const rosterCount = roster.filter((player) => player.name.trim()).length;

  return (
    <aside className="rounded-lg border border-border bg-surface/70 p-3.5">
      <p className="mono-label text-muted-foreground">Preview</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="display-title flex h-10 w-10 items-center justify-center rounded-md bg-brand text-lg text-brand-foreground">
          {initialsFor(name)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground">
            {name.trim() || (isAcademy ? 'Academy workspace' : 'Player profile')}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge variant="outline" className="mono-label rounded-md">
              {isAcademy ? 'academy' : 'individual'}
            </Badge>
            <Badge variant="muted" className="mono-label rounded-md">
              {isAcademy ? `${rosterCount} players` : handedness ? `${handedness}-handed` : 'hand optional'}
            </Badge>
          </div>
        </div>
      </div>
    </aside>
  );
}

function SectionTitle({ kicker, title, children }) {
  return (
    <div className="mb-4 flex flex-col gap-2 border-b border-border pb-3">
      <p className="mono-label text-muted-foreground">{kicker}</p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="display-title text-3xl text-foreground">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function FieldBlock({ label, hint, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="mono-label text-muted-foreground">{label}</label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function RosterRow({ player, index, removable, onChange, onRemove }) {
  return (
    <div className="grid grid-cols-[36px_1fr_auto] items-center gap-2">
      <span className="mono-label flex h-9 w-9 items-center justify-center rounded-md bg-surface text-muted-foreground">
        {index + 1}
      </span>
      <Input
        value={player.name}
        placeholder={`Player ${index + 1} name`}
        onChange={(event) => onChange(event.target.value)}
        className="h-10"
      />
      {removable ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label="Remove player"
          className="h-10 w-10"
        >
          <X />
        </Button>
      ) : (
        <span className="h-10 w-10" aria-hidden="true" />
      )}
    </div>
  );
}

function HandednessButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors',
        active
          ? 'border-brand bg-brand-subtle text-brand-subtle-foreground shadow-[inset_0_0_0_1px_hsl(var(--brand))]'
          : 'border-border bg-background text-muted-foreground hover:bg-surface hover:text-foreground'
      )}
    >
      <Users className="h-4 w-4" />
      {children}
    </button>
  );
}

function ProgressStrip({ isAcademy, hasName, hasRoster }) {
  const items = [
    { label: 'Account type', done: true },
    { label: isAcademy ? 'Workspace name' : 'Player name', done: hasName },
    { label: isAcademy ? 'Roster start' : 'Profile details', done: isAcademy ? hasRoster : hasName },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            'flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs',
            item.done ? 'border-brand/40 bg-brand-subtle/40 text-foreground' : 'border-border bg-background text-muted-foreground'
          )}
        >
          <span
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-full border',
              item.done ? 'border-brand bg-brand text-brand-foreground' : 'border-border'
            )}
          >
            {item.done ? <Check className="h-3 w-3" /> : <Circle className="h-2.5 w-2.5" />}
          </span>
          <span className="font-medium">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function AcademyForm({ name, setName, roster, setRoster }) {
  return (
    <div className="grid gap-4">
      <FieldBlock label="Academy / organization name">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Smash Point Academy"
          className="h-10"
        />
      </FieldBlock>

      <FieldBlock label="Initial player roster" hint="Add at least one player">
        <div className="grid gap-2">
          {roster.map((player, index) => (
            <RosterRow
              key={index}
              player={player}
              index={index}
              removable={roster.length > 1}
              onChange={(value) => {
                const next = roster.slice();
                next[index] = { name: value };
                setRoster(next);
              }}
              onRemove={() => setRoster(roster.filter((_, rosterIndex) => rosterIndex !== index))}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-1 w-fit"
            onClick={() => setRoster([...roster, { name: '' }])}
          >
            <Plus /> Add player
          </Button>
        </div>
      </FieldBlock>
    </div>
  );
}

function IndividualForm({ name, setName, handedness, setHandedness }) {
  return (
    <div className="grid gap-4">
      <FieldBlock label="Your name">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Aashrun Gautam"
          className="h-10"
        />
      </FieldBlock>

      <FieldBlock label="Playing hand" hint="Optional">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <HandednessButton
            active={handedness === 'right'}
            onClick={() => setHandedness(handedness === 'right' ? '' : 'right')}
          >
            Right-handed
          </HandednessButton>
          <HandednessButton
            active={handedness === 'left'}
            onClick={() => setHandedness(handedness === 'left' ? '' : 'left')}
          >
            Left-handed
          </HandednessButton>
        </div>
      </FieldBlock>
    </div>
  );
}

function FormatSelector({ format }) {
  const options = [
    { key: 'singles', title: 'Singles', desc: '1v1 movement, strokes, and rally analysis.', available: true },
    { key: 'doubles', title: 'Doubles', desc: 'Four-player tracking and rotations.', available: false },
  ];
  return (
    <FieldBlock label="Match format" hint="Doubles is on the roadmap">
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => {
          const active = format === opt.key;
          return (
            <div
              key={opt.key}
              aria-disabled={!opt.available}
              className={cn(
                'relative rounded-md border p-3 transition-colors',
                !opt.available && 'cursor-not-allowed opacity-60',
                active
                  ? 'border-brand bg-brand-subtle/45 shadow-[inset_0_0_0_1px_hsl(var(--brand))]'
                  : 'border-border bg-background'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="display-title text-lg text-foreground">{opt.title}</span>
                {opt.available ? (
                  active && <Check className="h-4 w-4 text-brand" />
                ) : (
                  <Badge variant="warning" className="mono-label rounded">coming soon</Badge>
                )}
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{opt.desc}</p>
            </div>
          );
        })}
      </div>
    </FieldBlock>
  );
}

function CreatedItems({ isAcademy, selectedPersona }) {
  const items = isAcademy
    ? ['Organization account', 'Player roster', 'Shared performance history']
    : ['Individual account', 'Player identity', 'Personal performance history'];

  return (
    <div className="rounded-lg border border-border bg-background p-3.5">
      <p className="mono-label text-muted-foreground">What gets created</p>
      <div className="mt-3 grid gap-2.5">
        {items.map((item) => (
          <div key={item} className="flex items-center gap-3 text-sm text-foreground">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-subtle-foreground">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>
      <div>
        <p className="mono-label mt-5 text-muted-foreground">Selected mode</p>
        <div className="mt-2 rounded-md border border-border bg-surface/70 p-3">
          <div className="display-title text-2xl text-foreground">{selectedPersona.title}</div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{selectedPersona.desc}</p>
        </div>
      </div>
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { account, refresh } = useAccount();
  const [type, setType] = useState('academy');
  const [name, setName] = useState('');
  const [handedness, setHandedness] = useState('');
  const [roster, setRoster] = useState([{ name: '' }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (account) return <Navigate to="/" replace />;

  const selectedPersona = PERSONAS.find((persona) => persona.type === type);
  const SelectedIcon = selectedPersona.icon;
  const isAcademy = type === 'academy';
  const hasName = Boolean(name.trim());
  const hasRoster = roster.some((player) => player.name.trim());
  const ready = hasName && (!isAcademy || hasRoster);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await submitOnboarding({
        type,
        name,
        handedness: !isAcademy && handedness ? handedness : undefined,
        players: isAcademy ? roster.filter((player) => player.name.trim()) : undefined,
      });
      await refresh();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface text-foreground">
      <CourtLines />
      <header className="relative z-10 mx-auto flex h-32 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <BrandMark />
        <LogoutButton variant="ghost" size="sm">
          Log out
        </LogoutButton>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-8rem)] w-full max-w-7xl gap-6 px-5 pb-8 pt-4 sm:px-8 lg:grid-cols-[minmax(340px,0.78fr)_minmax(0,1.22fr)] lg:items-start lg:pb-10">
        <section className="rounded-lg border border-border bg-background/86 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.12)] backdrop-blur dark:bg-background/78">
          <div className="mb-5">
            <Badge variant="brand" className="mono-label rounded-md">
              workspace setup
            </Badge>
            <h1 className="display-title mt-4 text-4xl text-foreground">
              Choose the right film room.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
              NetCord separates academy reporting from personal review so every upload lands in the right history.
            </p>
          </div>

          <div className="grid gap-3">
            {PERSONAS.map((persona, index) => (
              <PersonaOption
                key={persona.type}
                persona={persona}
                index={index}
                selected={type === persona.type}
                onClick={() => setType(persona.type)}
              />
            ))}
          </div>

          <div className="mt-4">
            <WorkspaceSummary isAcademy={isAcademy} name={name} roster={roster} handedness={handedness} />
          </div>
        </section>

        <section className="rounded-lg border border-border bg-background shadow-[0_24px_90px_rgba(0,0,0,0.16)] dark:bg-background/96">
          <div className="grid border-b border-border p-5 lg:grid-cols-[1fr_auto] lg:items-start">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="mono-label rounded-md">
                  {selectedPersona.eyebrow}
                </Badge>
                <Badge variant="muted" className="mono-label rounded-md">
                  singles first
                </Badge>
              </div>
              <h2 className="display-title text-3xl text-foreground sm:text-4xl">
                {isAcademy ? 'Set up your academy' : 'Set up your profile'}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                {isAcademy
                  ? 'Create the workspace that will hold player videos, coverage metrics, and progress snapshots.'
                  : 'Create the player profile that will keep your uploads, weaknesses, and training notes together.'}
              </p>
            </div>
            <div className="mt-5 flex h-14 w-14 items-center justify-center rounded-lg border border-brand/45 bg-brand-subtle text-brand-subtle-foreground lg:mt-0">
              <SelectedIcon className="h-6 w-6" />
            </div>
          </div>

          <div className="grid gap-5 p-5">
            <ProgressStrip isAcademy={isAcademy} hasName={hasName} hasRoster={hasRoster} />

            <div className="grid gap-5 lg:grid-cols-[1fr_232px]">
              <form
                className="rounded-lg border border-border bg-surface/50 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (ready && !busy) submit();
                }}
              >
                <SectionTitle
                  kicker={isAcademy ? 'Academy details' : 'Player details'}
                  title={isAcademy ? 'Workspace basics' : 'Profile basics'}
                >
                  <Badge variant={ready ? 'success' : 'muted'} className="mono-label rounded-md">
                    {ready ? 'ready' : 'needs info'}
                  </Badge>
                </SectionTitle>

                <div className="mb-4">
                  <FormatSelector format="singles" />
                </div>

                {isAcademy ? (
                  <AcademyForm name={name} setName={setName} roster={roster} setRoster={setRoster} />
                ) : (
                  <IndividualForm
                    name={name}
                    setName={setName}
                    handedness={handedness}
                    setHandedness={setHandedness}
                  />
                )}

                {error && <p className="mt-4 text-sm text-danger">{error}</p>}

                <Button type="submit" className="mt-5 h-10 w-full" disabled={busy || !ready}>
                  {busy ? 'Setting up...' : isAcademy ? 'Create academy workspace' : 'Create my film room'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <CreatedItems isAcademy={isAcademy} selectedPersona={selectedPersona} />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
