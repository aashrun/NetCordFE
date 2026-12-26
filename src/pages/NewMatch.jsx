import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button.jsx';
import StepFrame from '../components/StepFrame.jsx';
import VideoDrop from '../components/VideoDrop.jsx';
import FilmingGuide from '../components/FilmingGuide.jsx';
import ScoreQuestion from '../components/match/ScoreQuestion.jsx';
import PickPlayer from '../components/newmatch/PickPlayer.jsx';
import ReadyToStart from '../components/newmatch/ReadyToStart.jsx';
import Sending from '../components/newmatch/Sending.jsx';
import WhoIsThat from '../components/newmatch/WhoIsThat.jsx';
import { useAccount } from '../lib/account.jsx';
import { uploadMatch } from '../lib/api.js';
import { takeVideo } from '../lib/pendingVideo.js';
import { NOTHING_SAID, problemWith, toRequest } from '../lib/scoring.js';
import { dayOf, titleFor, useFileUrl } from '../lib/videoFile.js';

const STEPS = 5;

// The way to a new match: the video, which player, who that is, the score at the start, and off it goes.
export default function NewMatch() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const { account } = useAccount();
  const players = account?.players || [];
  const academy = account?.type === 'academy';

  const [file, setFile] = useState(() => takeVideo());
  const [step, setStep] = useState(1);
  const [broken, setBroken] = useState(false);                  // the browser cannot show this kind of video
  const [duration, setDuration] = useState(null);
  const [side, setSide] = useState(null);
  const [pickedAt, setPickedAt] = useState(null);               // second of the picture they were pointed at in: later the players change ends
  const [subject, setSubject] = useState(null);                 // 'self' (own player) or 'other' (somebody to study)
  const [playerId, setPlayerId] = useState(query.get('player') || (players.length === 1 ? players[0].id : null));
  const [label, setLabel] = useState('');
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');                           // when it was played, 'YYYY-MM-DD'
  const [score, setScore] = useState(NOTHING_SAID);
  const [quick, setQuick] = useState(false);
  const [sent, setSent] = useState(null);                       // share that has arrived, while sending
  const [error, setError] = useState(null);
  const sending = useRef(null);
  const url = useFileUrl(file);

  useEffect(() => { if (file) { setTitle(titleFor(file)); setDay(dayOf(file)); setBroken(false); setDuration(null); setStep(2); } }, [file]);

  // Leaving the page would stop the sending.
  useEffect(() => {
    if (sent == null) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [sent]);

  const own = players.find((p) => p.id === playerId);
  const about = subject === 'other' ? label.trim() : academy ? own?.name : 'You';

  const start = async () => {
    setError(null);
    setSent(0);
    const job = uploadMatch({ file, title: title.trim(), playedAt: day, playerId, playerSide: side, pickedAt, analysisSubject: subject, focusLabel: subject === 'other' ? label.trim() : '', quickTest: quick, score: toRequest(score) }, setSent);
    sending.current = job;
    try {
      const match = await job.promise;
      navigate(`/matches/${match.id}`, { replace: true });
    } catch (e) {
      setSent(null);
      if (!e.stopped) setError(e.message);
    }
  };

  if (sent != null) return <Sending share={sent} bytes={file.size} onStop={() => sending.current?.cancel()} />;

  if (step === 1 || !file) {
    return (
      <>
        <StepFrame step={1} steps={STEPS} title="Add a match" sub="Choose a video of a singles match. We find the court, follow both players and write a report you can read in a minute.">
          <VideoDrop onFile={setFile} className="max-w-3xl" />
        </StepFrame>
        <div className="tramline mb-6 mt-14" />
        <h2 className="display-title mb-6 text-[26px] text-foreground">Where to put the camera</h2>
        <FilmingGuide />
      </>
    );
  }

  if (step === 2) {
    return (
      <StepFrame step={2} steps={STEPS} onBack={() => { setFile(null); setStep(1); }} title="Which player should we follow?" sub="Tap the player the report is about. We measure the other one too.">
        <div className="max-w-4xl">
          <PickPlayer
            url={url} broken={broken} onBroken={() => setBroken(true)} onDuration={setDuration} side={side}
            onPick={(s, at) => { setSide(s); setPickedAt(at ?? null); window.setTimeout(() => setStep(3), 260); }}
          />
        </div>
      </StepFrame>
    );
  }

  if (step === 3) {
    return (
      <StepFrame
        step={3} steps={STEPS} onBack={() => setStep(2)}
        title="Who is that?" sub={`The player ${side === 'far' ? 'further away' : 'closer to the camera'} in your video.`}
      >
        <WhoIsThat
          players={players} academy={academy} own={own} subject={subject} playerId={playerId} label={label}
          onSubject={setSubject} onPlayer={setPlayerId} onLabel={setLabel} onDone={() => setStep(4)}
        />
      </StepFrame>
    );
  }

  if (step === 4) {
    const wrong = problemWith(score);
    return (
      <StepFrame step={4} steps={STEPS} onBack={() => setStep(3)} title="Does the video start at 0–0?" sub="Then we can tell the score after every rally, and you can ask what happened at 14–16.">
        <form className="max-w-2xl" onSubmit={(e) => { e.preventDefault(); if (wrong) setError(wrong); else { setError(null); setStep(5); } }}>
          <ScoreQuestion value={score} onChange={(v) => { setScore(v); setError(null); }} names={{ you: about, them: 'Opponent' }} />
          {error && <p className="mt-6 rounded-lg bg-danger-subtle px-4 py-3 text-[15px] text-danger" role="alert">{error}</p>}
          <Button type="submit" size="xl" className="mt-9 px-10">Continue</Button>
        </form>
      </StepFrame>
    );
  }

  return (
    <StepFrame step={5} steps={STEPS} onBack={() => setStep(4)} title="Ready to start" sub="Give it a name you will recognise later.">
      <ReadyToStart
        file={file} duration={duration} about={about} side={side} title={title} onTitle={setTitle} day={day} onDay={setDay}
        quick={quick} onQuick={setQuick} error={error} onStart={start}
      />
    </StepFrame>
  );
}
