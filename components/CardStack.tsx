// Little illustration: a fanned stack of cards (empty states).
export default function CardStack({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative h-20 w-24 ${className}`}>
      <div className="absolute inset-x-3 top-2 h-16 -rotate-8 rounded-xl bg-brand-200 dark:bg-brand-900" />
      <div className="absolute inset-x-3 top-1 h-16 rotate-6 rounded-xl bg-fuchsia-200 dark:bg-fuchsia-900" />
      <div className="absolute inset-x-3 top-0 flex h-16 flex-col justify-center gap-1.5 rounded-xl bg-surface px-3 shadow-md ring-1 ring-line">
        <div className="h-2 w-10 rounded-full bg-brand-500" />
        <div className="h-2 w-7 rounded-full bg-ink/15" />
      </div>
    </div>
  );
}
