import CalibrationCanvas from '../calibration/CalibrationCanvas.jsx';
import { friendlyError } from '../../lib/words.js';

// The four corners of the court, by hand: asked for when we did not find them, or to put them right.
export default function CourtHelp({ match, auto, onSaved, onCancel }) {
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
