import { X } from 'lucide-react';

// One picture, as big as the window.
export default function ArtifactViewer({ artifact, onClose }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Inspect ${artifact.name}`}>
      <button type="button" onClick={onClose} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-black" aria-label="Close artifact viewer">
        <X className="h-5 w-5" />
      </button>
      <div className="flex max-h-full max-w-full flex-col">
        <img src={artifact.url} alt={artifact.name} className="min-h-0 max-h-[calc(100vh-90px)] max-w-full object-contain" />
        <span className="mt-2 text-center font-mono text-xs text-white/75">{artifact.name}</span>
      </div>
    </div>
  );
}
