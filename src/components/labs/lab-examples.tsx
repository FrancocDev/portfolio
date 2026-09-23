type LabExample = {
  label: string;
  context: string;
  value: string;
};

export function LabExamples({
  examples,
  onSelect,
  disabled = false,
}: {
  examples: LabExample[];
  onSelect: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <section aria-label="Demo examples" className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-foreground">Try a demo input</h3>
        <p className="text-xs text-muted-foreground">
          Load one into the editor to inspect or edit it. Nothing is submitted
          until you choose the run action below.
        </p>
      </div>
      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        role="group"
        aria-label="Load a demo input into the editor"
      >
        {examples.map(example => (
          <button
            key={example.label}
            type="button"
            onClick={() => onSelect(example.value)}
            disabled={disabled}
            aria-label={`Load ${example.label} into the editor`}
            className="group flex flex-col gap-1 rounded-md border border-border px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-sm font-medium text-foreground">
              {example.label}
            </span>
            <span className="text-xs leading-5 text-muted-foreground">
              {example.context}
            </span>
            <span className="mt-1 text-xs font-medium text-primary">
              Load into editor <span aria-hidden="true">→</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
