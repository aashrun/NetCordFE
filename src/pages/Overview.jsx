import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FilmingGuide from '../components/FilmingGuide.jsx';
import MatchCard from '../components/MatchCard.jsx';
import VideoDrop from '../components/VideoDrop.jsx';
import WaitingMatches from '../components/WaitingMatches.jsx';
import PlayerDashboard from '../components/dashboard/PlayerDashboard.jsx';
import PlayerPick from '../components/dashboard/PlayerPick.jsx';
import { Loading } from '../components/shared.jsx';
import { useAccount } from '../lib/account.jsx';
import { holdVideo } from '../lib/pendingVideo.js';
import { SKILL } from '../lib/skills.js';
import { useMatches } from '../lib/useMatches.js';
import { useProgress } from '../lib/useProgress.js';
import { firstName, playedOn, plural } from '../lib/words.js';

const LAST_PICK = 'netcord-home-player';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

// The one thing worth saying first: what changed with the last match, or how much there is to go on.
function news(progress, who) {
  if (!progress?.sure.matches) return null;
  const moved = Object.entries(progress.skills).filter(([, s]) => s.change?.way).sort((a, b) => Math.abs(b[1].change.by) - Math.abs(a[1].change.by));
  const good = moved.find(([, s]) => s.change.way > 0) || moved[0];
  if (good) return `${who} ${SKILL[good[0]].title.toLowerCase()} got ${good[1].change.way > 0 ? 'better' : 'weaker'} in the last match.`;
  return progress.sure.matches === 1 ? 'One match is measured. With every match the picture gets surer.' : `${who} level is steady over ${plural(progress.sure.matches, 'match', 'matches')}.`;
}

export default function Overview() {
  const { account } = useAccount();
  const navigate = useNavigate();
  const { matches } = useMatches();
  const [picked, setPicked] = useState(() => localStorage.getItem(LAST_PICK));
  const academy = account?.type === 'academy';
  const name = academy ? account?.name : firstName(account?.name);
  const players = account?.players || [];
  const own = (matches || []).filter((m) => m.status === 'done' && m.analysisSubject !== 'other');
  const withMatches = players.filter((p) => own.some((m) => m.playerId === p.id));
  const newest = own.reduce((a, m) => (!a || new Date(playedOn(m)) > new Date(playedOn(a)) ? m : a), null);
  const player = withMatches.find((p) => p.id === picked) || withMatches.find((p) => p.id === newest?.playerId) || null;
  const { progress, setPlan } = useProgress(player?.id, own.length);
  const add = (file) => { holdVideo(file); navigate('/matches/new'); };
  const pick = (id) => { localStorage.setItem(LAST_PICK, id); setPicked(id); };

  if (!matches || !account) return <Loading />;

  if (!matches.length) {
    return (
      <>
        <h1 className="display-title text-balance text-[38px] text-foreground sm:text-[56px]">{greeting()}{name ? `, ${name}` : ''}.</h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
          Add a video of a singles match. You get back every rally to watch again, six skills measured against the best of the world, and three things to work on.
        </p>
        <VideoDrop onFile={add} title="Add your first match" sub="drop the video here, or tap to choose it" className="mt-9 max-w-3xl" />
        <div className="tramline mb-6 mt-14" />
        <h2 className="display-title mb-6 text-[26px] text-foreground">Where to put the camera</h2>
        <FilmingGuide />
      </>
    );
  }

  const latest = matches.filter((m) => m.status === 'done').sort((a, b) => new Date(playedOn(b)) - new Date(playedOn(a))).slice(0, 5);
  const self = !academy;
  return (
    <>
      <div className="mb-7">
        <h1 className="display-title text-balance text-[34px] text-foreground sm:text-[46px]">{greeting()}{name ? `, ${name}` : ''}.</h1>
        <p className="mt-2 min-h-7 text-[17px] text-muted-foreground">{news(progress, self ? 'Your' : `${firstName(player?.name)}’s`) || `${plural(latest.length, 'report')} ready to read.`}</p>
      </div>
      <WaitingMatches matches={matches} />
      {withMatches.length > 1 && <div className="mb-5"><PlayerPick players={withMatches} active={player?.id} onPick={pick} /></div>}
      {player && (progress ? <PlayerDashboard progress={progress} self={self} onPlan={setPlan} /> : <div className="h-[560px] animate-pulse rounded-2xl bg-background" />)}

      <div className="tramline mb-6 mt-14" />
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="display-title text-[26px] text-foreground">{latest.length ? 'Latest matches' : 'Add another match'}</h2>
        {latest.length > 0 && <Link to="/matches" className="text-[15px] font-semibold text-muted-foreground hover:text-foreground">See all</Link>}
      </div>
      <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {latest.map((m) => <MatchCard key={m.id} match={m} showPlayer={academy} />)}
        <VideoDrop onFile={add} title="Add a match" sub="drop the video here" />
      </div>
    </>
  );
}
