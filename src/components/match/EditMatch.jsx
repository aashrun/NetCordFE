import { useState } from 'react';
import { Button } from '../ui/button.jsx';
import Dialog from '../ui/dialog.jsx';
import { Input } from '../ui/input.jsx';
import { editMatch } from '../../lib/api.js';
import { isoDay, playedOn } from '../../lib/words.js';

// The name of a match and the day it was played. The day decides its place in the lines of the player.
export default function EditMatch({ match, onSaved, onClose }) {
  const [title, setTitle] = useState(match.title);
  const [day, setDay] = useState(isoDay(playedOn(match)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved(await editMatch(match.id, { title, playedAt: day }));
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog title="Name and day" onClose={onClose} className="max-w-[520px]">
      <form onSubmit={save} className="grid gap-5 p-7">
        <h2 className="display-title text-[26px] text-foreground">Name and day</h2>
        <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
          Name of the match
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="h-12 text-lg font-semibold" />
        </label>
        <label className="grid gap-1.5 text-[15px] font-semibold text-foreground">
          Played on
          <Input type="date" value={day} max={isoDay(new Date())} onChange={(e) => setDay(e.target.value)} className="h-12 w-fit text-lg" />
        </label>
        {error && <p className="text-[15px] text-danger" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" size="xl" disabled={busy || !title.trim()}>Save</Button>
          <Button type="button" variant="ghost" className="h-12 rounded-full px-5" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}
