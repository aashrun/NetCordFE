import { FileJson2 } from 'lucide-react';

// What the candidate has written, word for word.
export default function RawResult({ workspace, files }) {
  if (!workspace.validation && !workspace.candidateResult && !files.length) return null;
  return (
    <details className="mt-4 border border-border bg-background">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-foreground">
        <span className="flex items-center gap-2"><FileJson2 className="h-4 w-4 text-brand" /> Raw result data</span>
        <span className="font-mono text-[10px] font-normal text-muted-foreground">No interpretation</span>
      </summary>
      <pre className="max-h-[520px] overflow-auto border-t border-border bg-[#0b0d0e] p-4 text-xs leading-5 text-[#d9e3dc]">
        {JSON.stringify(workspace.validation || workspace.candidateResult, null, 2)}
      </pre>
      <div className="flex flex-wrap gap-2 border-t border-border p-3">
        {files.map((artifact) => (
          <a key={artifact.name} href={artifact.url} target="_blank" rel="noreferrer" className="font-mono text-[10px] text-brand hover:underline">
            {artifact.name}
          </a>
        ))}
      </div>
    </details>
  );
}
