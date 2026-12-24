import { Image as ImageIcon, Maximize2, Video } from 'lucide-react';

function formatBytes(value) {
  if (!Number.isFinite(value)) return '';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function Artifact({ artifact, onOpen }) {
  const image = artifact.type === 'image';
  const Icon = image ? ImageIcon : Video;
  return (
    <figure className="border border-border bg-background">
      {image ? (
        <button
          type="button"
          onClick={() => onOpen(artifact)}
          className="group relative block w-full bg-black/95"
          title={`Open ${artifact.name} full size`}
        >
          <img src={artifact.url} alt={artifact.name} className="aspect-[4/3] w-full object-contain" />
          <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-md bg-black/70 text-white opacity-80 transition-opacity group-hover:opacity-100">
            <Maximize2 className="h-4 w-4" />
          </span>
        </button>
      ) : (
        <video src={artifact.url} controls preload="metadata" className="aspect-video w-full bg-black object-contain" />
      )}
      <figcaption className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-foreground">
          <Icon className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="truncate">{artifact.name}</span>
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">{formatBytes(artifact.size)}</span>
      </figcaption>
    </figure>
  );
}

// The pictures and videos a candidate has made. onOpen: look at one of them in full size.
export default function ArtifactPictures({ artifacts, onOpen }) {
  if (!artifacts.length) {
    return (
      <div className="mt-4 border border-dashed border-border px-5 py-10 text-center">
        <ImageIcon className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-2 text-sm font-semibold text-foreground">No visual outputs yet</p>
        <p className="mt-1 text-xs text-muted-foreground">Run the candidate to generate images, timelines, or video overlays.</p>
      </div>
    );
  }
  return (
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      {artifacts.map((artifact) => <Artifact key={artifact.name} artifact={artifact} onOpen={onOpen} />)}
    </div>
  );
}
