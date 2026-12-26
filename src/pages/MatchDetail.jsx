import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpDown, Download, Grid2x2, ListChecks, Loader2, Pencil, RefreshCw, Send, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Loading } from '../components/shared.jsx';
import Notice from '../components/Notice.jsx';
import CourtHelp from '../components/match/CourtHelp.jsx';
import EditMatch from '../components/match/EditMatch.jsx';
import MatchHeader from '../components/match/MatchHeader.jsx';
import MatchMenu from '../components/match/MatchMenu.jsx';
import CheckOpen from '../components/point/CheckOpen.jsx';
import Reading from '../components/report/Reading.jsx';
import Report from '../components/report/Report.jsx';
import PdfDialog from '../components/share/PdfDialog.jsx';
import ShareDialog from '../components/share/ShareDialog.jsx';
import { deleteMatch, reprocessMatch, switchPlayer } from '../lib/api.js';
import { useCorners } from '../lib/useCorners.js';
import { useMatch } from '../lib/useMatch.js';
import { usePaper } from '../lib/usePaper.js';
import { friendlyError, isBusy } from '../lib/words.js';

// The name of the file when the report is saved as a PDF.
function useTitle(title) {
  useEffect(() => {
    if (!title) return undefined;
    const before = document.title;
    document.title = `${title} - NetCord report`;
    return () => { document.title = before; };
  }, [title]);
}

export default function MatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { match, error, setError, follow, change } = useMatch(id);
  const [fixing, setFixing] = useState(false);
  const [editing, setEditing] = useState(false);          // its name and its day
  const [sending, setSending] = useState(null);           // 'share' or 'pdf': what is being made for somebody
  const [paper, setPaper] = usePaper();
  const [turning, setTurning] = useState(false);          // the report is being written for the other player
  const [checking, setChecking] = useState(false);        // somebody looks at the strokes that are not sure
  const corners = useCorners(match);
  useTitle(match?.title);

  if (!match) return error ? <Notice title="This match could not be opened" text={error} /> : <Loading />;

  const { status, report } = match;
  const done = status === 'done';

  const read = async ({ ask, analyzeOnly = false } = {}) => {
    if (ask && !window.confirm(ask)) return;
    try {
      await reprocessMatch(id, { analyzeOnly });
      setFixing(false);
      follow();
    } catch (e) {
      setError(e.message);
    }
  };
  const turn = async () => {
    setTurning(true);
    setError(null);
    try {
      const turned = await switchPlayer(id, match.playerSide === 'far' ? 'near' : 'far');
      change(turned);
      if (turned.noteComes) follow();
    } catch (e) {
      setError(e.message);
    }
    setTurning(false);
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

  const check = done && match.canKeepScore && report?.check?.open > 0 ? () => { setSending(null); setChecking(true); } : null;
  const menu = [
    { label: 'Name and day', text: 'What it is called, and when it was played', icon: Pencil, onClick: () => setEditing(true) },
    done && !turning && match.canKeepScore && {
      label: match.analysisSubject === 'other' ? 'It is the other player' : 'I am the other player',
      text: 'Turns the report around in a few seconds', icon: ArrowUpDown, onClick: turn,
    },
    check && { label: 'Check strokes', text: `${report.check.open} are not sure. Look at a dozen and say what they were`, icon: ListChecks, onClick: check },
    done && { label: 'Fix the court', text: 'If the lines do not fit the picture', icon: Grid2x2, onClick: () => setFixing(true) },
    !isBusy(match) && { label: 'Read the video again', text: 'From the start, with the newest version', icon: RefreshCw, onClick: () => read({ ask: done && 'Read this video again from the start? The new report replaces this one.' }) },
    { label: 'Delete this match', icon: Trash2, danger: true, onClick: remove },
  ].filter(Boolean);

  return (
    <article>
      <Link to="/matches" className="mb-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground hover:text-foreground print:hidden">
        <ArrowLeft className="h-4 w-4" /> All matches
      </Link>
      <MatchHeader match={match} code={paper?.code}>
        <div className="flex shrink-0 items-center gap-2 print:hidden">
          {done && !fixing && report && !report.outdated && (
            <>
              <Button className="h-10 rounded-full px-5" onClick={() => setSending('share')}><Send /> Share</Button>
              <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => setSending('pdf')}><Download /> PDF</Button>
            </>
          )}
          <MatchMenu items={menu} />
        </div>
      </MatchHeader>

      {sending === 'share' && <ShareDialog player={match.player} match={match} onCheck={check} onClose={() => setSending(null)} />}
      {sending === 'pdf' && <PdfDialog match={match} onPrint={(p) => { setSending(null); setPaper(p); }} onClose={() => setSending(null)} />}
      {checking && <CheckOpen match={match} onFixed={change} onClose={() => setChecking(false)} />}
      {editing && <EditMatch match={match} onSaved={({ title, playedAt }) => change({ title, playedAt })} onClose={() => setEditing(false)} />}
      {error && <p className="mb-6 rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
      {turning && (
        <p className="mb-6 flex items-center gap-3 rounded-lg bg-muted px-4 py-3 text-[15px] text-foreground print:hidden" role="status">
          <Loader2 className="h-5 w-5 animate-spin" /> Turning the report around…
        </p>
      )}
      {(status === 'awaiting_calibration' || fixing) && (
        <CourtHelp match={match} auto={corners} onSaved={() => { setFixing(false); follow(); }} onCancel={fixing ? () => setFixing(false) : null} />
      )}
      {isBusy(match) && <Reading match={match} />}
      {status === 'failed' && (
        <Notice title="This video did not work" text={friendlyError(match.error)}>
          <Button onClick={() => read()}><RefreshCw /> Try again</Button>
        </Notice>
      )}
      {done && !fixing && report && <Report match={match} paper={paper?.kind} onRead={read} onChange={change} onCheck={check} />}
    </article>
  );
}
