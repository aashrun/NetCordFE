import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, MoreHorizontal, RefreshCw, Trash2, Grid2x2 } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Loading } from '../components/shared.jsx';
import CalibrationCanvas from '../components/CalibrationCanvas.jsx';
import Logo from '../components/Logo.jsx';
import Reading from '../components/report/Reading.jsx';
import ReportHead from '../components/report/ReportHead.jsx';
import CoachNote from '../components/report/CoachNote.jsx';
import Notes from '../components/report/Notes.jsx';
import MatchVideo from '../components/report/MatchVideo.jsx';
import FavouriteShots from '../components/report/FavouriteShots.jsx';
import HowSure from '../components/report/HowSure.jsx';
import CoachDetails from '../components/report/CoachDetails.jsx';
import RallyTable from '../components/report/RallyTable.jsx';
import Section from '../components/report/Section.jsx';
import { getMatch, deleteMatch, reprocessMatch } from '../lib/api.js';
import { friendlyError, fullDate, howLong, isBusy, matchPeople, whoIsWho } from '../lib/words.js';

function Menu({ items }) {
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
        <div role="menu" className="absolute right-0 top-12 z-20 w-[290px] overflow-hidden rounded-xl border border-border bg-background p-1.5 shadow-2xl">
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

function Notice({ title, text, children }) {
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

function CourtHelp({ match, auto, onSaved, onCancel }) {
  const asked = match.status === 'awaiting_calibration';
  let why = 'If the blue lines do not lie on the painted ones, move the four corners. The numbers are worked out again afterwards.';
  if (asked && match.error) why = friendlyError(match.error);
  else if (asked && auto) why = 'We are not sure about the court lines in this video. Check the four outside corners, and we do the rest.';
  else if (asked) why = 'We could not find the court lines in this video by ourselves. Put a point on each of the four outside corners, and we do the rest.';
  return (
    <div>
      <h2 className="display-title text-[28px] text-foreground sm:text-[34px]">{asked ? 'Show us the court' : 'Fix the court'}</h2>
      <p className="mb-6 mt-3 max-w-2xl text-[17px] leading-7 text-muted-foreground">{why}</p>
      <CalibrationCanvas matchId={match.id} imageSrc={match.artifacts?.frame || undefined} initialPoints={auto} onSaved={onSaved} onCancel={onCancel} />
    </div>
  );
}

export default function MatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);
  const [fixing, setFixing] = useState(false);
  const [auto, setAuto] = useState(null);
  const [round, setRound] = useState(0);       // goes up when something starts the reading again

  useEffect(() => {
    let timer;
    let gone = false;
    const poll = () =>
      getMatch(id)
        .then((m) => {
          if (gone) return;
          setMatch(m);
          setError(null);
          if (isBusy(m)) timer = setTimeout(poll, 2000);
        })
        .catch((e) => {
          if (gone) return;
          setError(e.message);
          timer = setTimeout(poll, 5000);      // the server may just be restarting
        });
    poll();
    return () => { gone = true; clearTimeout(timer); };
  }, [id, round]);

  const cornersUrl = match?.artifacts?.cornersAuto;
  const saved = match?.court?.corners_refined || match?.court?.corners_raw;
  useEffect(() => {
    if (saved) { setAuto(saved); return; }
    if (!cornersUrl) return;
    fetch(cornersUrl).then((r) => r.json())
      .then((d) => setAuto(d?.plausible === false ? null : d?.corners || null))   // never offer corners we do not believe ourselves
      .catch(() => {});
  }, [cornersUrl, saved]);

  // The name of the file when the report is saved as a PDF.
  useEffect(() => {
    if (!match) return undefined;
    const before = document.title;
    document.title = `${match.title} - NetCord report`;
    return () => { document.title = before; };
  }, [match?.title]);

  if (!match) return error ? <Notice title="This match could not be opened" text={error} /> : <Loading />;

  const { status } = match;
  const busy = isBusy(match);
  const done = status === 'done';
  const report = match.report;
  const who = whoIsWho(match);
  const names = { you: who.you, them: who.them, youShort: who.short, themShort: who.them === 'Opponent' ? 'Opp.' : who.them, short: who.short };

  const again = async (question) => {
    if (question && !window.confirm(question)) return;
    try {
      await reprocessMatch(id, true);
      setFixing(false);
      setRound((k) => k + 1);
    } catch (e) {
      setError(e.message);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${match.title}" with its video and its report? This cannot be undone.`)) return;
    try {
      await deleteMatch(id);
      navigate('/matches');
    } catch (e) {
      setError(e.message);
    }
  };

  const menu = [
    done && { label: 'Fix the court', text: 'If the lines do not fit the picture', icon: Grid2x2, onClick: () => setFixing(true) },
    !busy && { label: 'Read the video again', text: 'From the start, with the newest version', icon: RefreshCw, onClick: () => again(done ? 'Read this video again from the start? The new report replaces this one.' : null) },
    { label: 'Delete this match', icon: Trash2, danger: true, onClick: remove },
  ].filter(Boolean);

  return (
    <article>
      <Link to="/matches" className="mb-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground print:hidden">
        <ArrowLeft className="h-4 w-4" /> All matches
      </Link>
      <header className="mb-10 flex items-start justify-between gap-4 print:mb-6">
        <div className="min-w-0">
          <Logo className="mb-4 hidden h-14 w-auto print:block" />
          <h1 className="line-clamp-2 text-xl font-bold leading-7 text-foreground sm:text-2xl sm:leading-8">{match.title}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {[matchPeople(match), fullDate(match.createdAt), match.meta?.duration_sec && `${howLong(match.meta.duration_sec)} of video`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 print:hidden">
          {done && !fixing && report && !report.outdated && (
            <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => window.print()}>
              <Download /> <span className="hidden sm:inline">Save as PDF</span><span className="sm:hidden">PDF</span>
            </Button>
          )}
          <Menu items={menu} />
        </div>
      </header>

      {error && <p className="mb-6 rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}

      {(status === 'awaiting_calibration' || fixing) && (
        <CourtHelp
          match={match} auto={auto}
          onSaved={() => { setFixing(false); setRound((k) => k + 1); }}
          onCancel={fixing ? () => setFixing(false) : null}
        />
      )}

      {busy && <Reading match={match} />}

      {status === 'failed' && (
        <Notice title="This video did not work" text={friendlyError(match.error)}>
          <Button onClick={() => again()}><RefreshCw /> Try again</Button>
        </Notice>
      )}

      {done && !fixing && report && (
        <>
          {report.outdated ? (
            <Notice
              title="This report is from an older version"
              text="The old version measured distances too long and missed rallies. Read the video again to get the new report."
            >
              <Button onClick={() => again()}><RefreshCw /> Read it again</Button>
            </Notice>
          ) : (
            <>
              <ReportHead match={match} report={report} names={names} />
              <CoachNote match={match} />
              <Notes report={report} names={names} />
            </>
          )}
          <Section
            title={report.rallies.length ? 'Watch the rallies' : 'The video'} className="print:hidden"
            sub={report.rallies.length
              ? 'Every bar is one rally: the wider the longer, the taller the more shots. Tap one to watch it.'
              : !report.outdated && 'We found no rallies in this video.'}
          >
            <MatchVideo match={match} report={report} names={names} onReport={(r) => setMatch((m) => ({ ...m, report: r }))} />
          </Section>
          {!report.outdated && (
            <>
              <FavouriteShots report={report} names={names} />
              <HowSure match={match} report={report} names={names} />
              <RallyTable report={report} names={names} />
              <CoachDetails match={match} report={report} names={names} />
            </>
          )}
        </>
      )}
    </article>
  );
}
