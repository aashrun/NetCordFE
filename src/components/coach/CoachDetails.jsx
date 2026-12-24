import Habits from '../habits/Habits.jsx';
import CameraNumbers from './CameraNumbers.jsx';
import Fold from './Fold.jsx';
import MovementNumbers from './MovementNumbers.jsx';
import ShotByShot from './ShotByShot.jsx';

// All the numbers behind the report, for those who want them.
export default function CoachDetails({ match, report, names }) {
  const a = match.artifacts || {};
  const trusted = report.strokes.trusted;
  return (
    <section className="mt-14 print:hidden">
      <div className="tramline mb-5" />
      <h2 className="display-title text-[26px] text-foreground">For coaches</h2>
      <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted-foreground">All the numbers behind the report. Nobody has to read this part.</p>
      <div className="mt-4 rounded-xl border border-border bg-background px-5">
        <Fold title="All movement numbers" sub="Distance, speed and time in each part of the court">
          <MovementNumbers match={match} names={names} />
        </Fold>
        {a.brain && (
          <Fold
            title={trusted ? 'Habits, game plan and technique' : 'Movement compared with professionals'}
            sub={trusted ? 'What each player tends to do, with the rallies that show it' : 'Habits and game plan need the names of the shots, which this camera cannot give'}
          >
            <Habits match={match} trusted={trusted} names={names} />
          </Fold>
        )}
        {a.shots && (
          <Fold title="Shot by shot" sub="See or correct every shot">
            <ShotByShot match={match} names={names} />
          </Fold>
        )}
        {(a.heatmap || a.movementTrail) && (
          <Fold title="Pictures of the movement" sub="Where the players were, and the paths they ran">
            <div className="grid gap-6 sm:grid-cols-2">
              {a.heatmap && <img src={a.heatmap} alt="Where the players were" className="mx-auto max-h-[560px] rounded-md" />}
              {a.movementTrail && <img src={a.movementTrail} alt="The paths the players ran" className="mx-auto max-h-[560px] rounded-md" />}
            </div>
          </Fold>
        )}
        <Fold title="Camera and court" sub="How the video was measured">
          <CameraNumbers match={match} />
        </Fold>
      </div>
    </section>
  );
}
