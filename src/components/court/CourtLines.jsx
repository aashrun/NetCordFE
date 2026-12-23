// The badminton court, drawn from its real measurements in metres.
// x runs across (0 to 6.10), y from the far baseline (0) to the near one (13.40).

export const COURT_W = 6.1;
export const COURT_L = 13.4;
export const NET_Y = 6.7;

// Same order in which a court is painted: outside first, then the inner lines.
export const LINES = [
  [0, COURT_L, COURT_W, COURT_L],                       // near baseline
  [0, COURT_L, 0, 0],
  [COURT_W, COURT_L, COURT_W, 0],
  [0, 0, COURT_W, 0],                                   // far baseline
  [0.46, COURT_L, 0.46, 0],                             // singles side lines
  [COURT_W - 0.46, COURT_L, COURT_W - 0.46, 0],
  [0, COURT_L - 0.76, COURT_W, COURT_L - 0.76],         // long service lines (doubles)
  [0, 0.76, COURT_W, 0.76],
  [0, NET_Y + 1.98, COURT_W, NET_Y + 1.98],             // short service lines
  [0, NET_Y - 1.98, COURT_W, NET_Y - 1.98],
  [COURT_W / 2, COURT_L, COURT_W / 2, NET_Y + 1.98],    // centre lines
  [COURT_W / 2, 0, COURT_W / 2, NET_Y - 1.98],
];

// `painted`: how many lines are there already (all of them by default). Lines
// that come in are drawn from one end to the other.
export function CourtLines({ painted = LINES.length, animate = false, floor = true, width = 0.05, opacity = 0.55 }) {
  return (
    <g>
      {floor && <rect x="0" y="0" width={COURT_W} height={COURT_L} fill="hsl(var(--court))" />}
      <g stroke="hsl(var(--court-line))" strokeOpacity={opacity} strokeWidth={width} strokeLinecap="square" fill="none">
        {LINES.slice(0, painted).map(([x1, y1, x2, y2], i) => (
          <line
            key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            pathLength={animate ? 1 : undefined}
            className={animate ? 'paint-line' : undefined}
            strokeLinecap={animate ? 'butt' : 'square'}
          />
        ))}
      </g>
    </g>
  );
}

// The net from above: a line a little wider than the court, with its two posts.
export function NetLine({ width = 0.07 }) {
  return (
    <g>
      <line x1={-0.25} y1={NET_Y} x2={COURT_W + 0.25} y2={NET_Y} stroke="hsl(var(--foreground))" strokeWidth={width} />
      {[0, COURT_W].map((x) => (
        <circle key={x} cx={x} cy={NET_Y} r={width * 1.5} fill="hsl(var(--foreground))" />
      ))}
    </g>
  );
}
