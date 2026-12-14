// Shows at most `max` problems (so it always fits on screen); fixing them reveals the rest.
export default function Errors({ errors, max = 3 }: { errors: string[]; max?: number }) {
  if (!errors.length) return null;
  const shown = errors.slice(0, max);
  const more = errors.length - shown.length;
  return (
    <div role="alert" className="shrink-0 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
      <ul className="list-disc space-y-0.5 pl-4 break-words">
        {shown.map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
      {more > 0 && <p className="mt-1 font-medium">…and {more} more. Fix these first.</p>}
    </div>
  );
}
