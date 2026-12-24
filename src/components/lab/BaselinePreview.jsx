// What the main pipeline has made of this stage, to compare with.
export default function BaselinePreview({ stage, match }) {
  const artifacts = match?.artifacts || {};
  const coachSummary = match?.aiInsights?.coach?.coachSummary || match?.aiInsights?.summary;

  if ([1, 2].includes(stage.id) && artifacts.thumb) {
    return <img src={artifacts.thumb} alt="Baseline reference frame" className="aspect-video w-full object-cover" />;
  }

  if ([3, 4, 5, 6, 7].includes(stage.id) && artifacts.overlayVideo) {
    return (
      <video
        src={artifacts.overlayVideo}
        controls
        preload="metadata"
        className="aspect-video w-full bg-black object-contain"
      />
    );
  }

  if (stage.id === 8 && coachSummary) {
    return (
      <div className="border-l-4 border-brand bg-brand-subtle/30 p-5">
        <span className="mono-label text-brand-subtle-foreground">Current production reference</span>
        <p className="mt-3 text-sm leading-6 text-foreground">{coachSummary}</p>
      </div>
    );
  }

  if (stage.id === 9 && (artifacts.heatmap || artifacts.movementTrail)) {
    return (
      <div className="grid gap-px bg-border sm:grid-cols-2">
        {[['Heatmap', artifacts.heatmap], ['Movement trail', artifacts.movementTrail]].map(([label, src]) => (
          src && (
            <figure key={label} className="bg-background p-3">
              <img src={src} alt={label} className="aspect-square w-full object-contain" />
              <figcaption className="mono-label mt-2 text-muted-foreground">{label}</figcaption>
            </figure>
          )
        ))}
      </div>
    );
  }

  return null;
}

// Is there anything to show for this stage?
export const hasBaseline = (stage, match) => Boolean(
  ([1, 2].includes(stage.id) && match?.artifacts?.thumb)
  || ([3, 4, 5, 6, 7].includes(stage.id) && match?.artifacts?.overlayVideo)
  || (stage.id === 8 && (match?.aiInsights?.coach?.coachSummary || match?.aiInsights?.summary))
  || (stage.id === 9 && (match?.artifacts?.heatmap || match?.artifacts?.movementTrail))
);
