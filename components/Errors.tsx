import { AlertIcon } from "./icons";

// Shows at most `max` problems (so it always fits on screen); fixing them reveals the rest.
export default function Errors({ errors, max = 3 }: { errors: string[]; max?: number }) {
  if (!errors.length) return null;
  const shown = errors.slice(0, max);
  const more = errors.length - shown.length;
  return (
    <div
      role="alert"
      className="flex shrink-0 gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/25"
    >
      <AlertIcon className="mt-0.5 text-rose-500" />
      <div className="min-w-0">
        <p className="font-semibold">{errors.length === 1 ? "One thing to fix" : `${errors.length} things to fix`}</p>
        <ul className="mt-0.5 list-disc space-y-0.5 pl-4 break-words">
          {shown.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
        {more > 0 && <p className="mt-1 font-medium">…and {more} more. Fix these first.</p>}
      </div>
    </div>
  );
}
