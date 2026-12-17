import { AlertIcon } from "./icons";

// Shows at most `max` problems (so it always fits on screen); fixing them reveals the rest.
export default function Errors({ errors, max = 3 }: { errors: string[]; max?: number }) {
  if (!errors.length) return null;
  const shown = errors.slice(0, max);
  const more = errors.length - shown.length;
  return (
    <div role="alert" className="page-in flex shrink-0 gap-3 rounded-2xl bg-again-soft px-4 py-3 text-sm text-ink ring-1 ring-again/20">
      <AlertIcon className="mt-0.5 text-again" />
      <div className="min-w-0">
        <p className="font-medium">{errors.length === 1 ? "One thing to fix" : `${errors.length} things to fix`}</p>
        <ul className="mt-0.5 space-y-0.5 break-words text-ink-soft">
          {shown.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
        {more > 0 && <p className="mt-1 text-muted">…and {more} more. Fix these first.</p>}
      </div>
    </div>
  );
}
