import { useEffect, useState } from 'react';
import CheckStrokes from './CheckStrokes.jsx';
import Dialog from '../ui/dialog.jsx';
import { openStrokes } from '../../lib/strokes.js';
import { useBook } from '../../lib/useBook.js';
import { namesOf } from '../../lib/words.js';

const AT_ONCE = 12;           // strokes: two minutes

// The strokes of a match that are most worth a look, a dozen at a time.
export default function CheckOpen({ match, onFixed, onClose }) {
  const names = namesOf(match);
  const book = useBook(match, names);
  const [events, setEvents] = useState(null);
  useEffect(() => { if (book && !events) setEvents(openStrokes(book).slice(0, AT_ONCE)); }, [book, events]);
  if (!events) return null;
  if (events.length) return <CheckStrokes match={match} book={book} names={names} events={events} onFixed={onFixed} onClose={onClose} />;
  return (
    <Dialog title="Check the strokes" onClose={onClose} className="max-w-[520px]">
      <p className="px-8 py-14 text-center text-[17px] leading-7 text-foreground">There is nothing left to check in this match.</p>
    </Dialog>
  );
}
