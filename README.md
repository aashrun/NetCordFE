# NetCordFE

The app. React, Vite, Tailwind. `npm install`, `npm run dev` (port 7006, talks to NetCordBE on 7005), `npm run build`.

`pages/` has one file per page; a page only puts parts together. The parts:

| Folder in `src/` | What is in it |
|---|---|
| `components/newmatch/`, `calibration/` | A new match: picking the video, which of the two you are, the score at the start; and, when the court was not found, dragging its corners into place. |
| `components/match/` | The score: the board, its chart, the question "does the video start at 0–0?", putting it right. |
| `components/point/` | Point by point: the video with everything NetCord sees drawn on it, the list with the search ("14–16"), the strokes to and fro, the rally in 3D. |
| `components/insight/` | What the points say: winners and mistakes, fast and slow, how each one plays, next to the best in the world. |
| `components/report/` | The report around it, also as PDF: headline, notes, favourite shots, how exact the numbers are. |
| `components/coach/`, `habits/` | For coaches: all numbers, every single shot, the camera; what each player does again and again. |
| `components/lab/` | The Lab: one stage of the reader taken out, to try something new without touching the real one. |
| `components/court/` | The court as a drawing, from its real measurements; the place of the camera. |
| `components/ui/`, `layout/`, `theme/` | Buttons and boxes, the frame of the app, light and dark. |
| `lib/` | No pictures, only thinking: `api.js` talks to the backend, `book.js` the match as one of the two players sees it, `homography.js` where a point of the court is in the picture, `flight.js` how a shuttle flies, `scoring.js` what the user says about the score, `words.js` all words for strokes, steps and people, and the hooks. |

"You" is always the player the match is about and always plays on the near half (`lib/book.js` turns the court).
