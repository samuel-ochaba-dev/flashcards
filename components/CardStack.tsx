// Little illustration: a fanned stack of paper index cards (empty states).
export default function CardStack({ className = "" }: { className?: string }) {
  const paper = "absolute inset-x-4 h-[68px] rounded-[10px] bg-surface ring-1 ring-line-strong";
  return (
    <div aria-hidden className={`relative h-24 w-32 ${className}`}>
      <div className={`${paper} top-4 -rotate-[9deg] opacity-70`} />
      <div className={`${paper} top-2.5 rotate-[5deg] opacity-90`} />
      <div className={`${paper} top-1 flex flex-col justify-center gap-2 px-3.5 shadow-[var(--shadow-raised)]`}>
        <div className="h-[5px] w-14 rounded-full bg-ink/80" />
        <div className="h-[5px] w-9 rounded-full bg-ink/15" />
        <div className="absolute top-2.5 right-3 h-1.5 w-1.5 rounded-full bg-ember" />
      </div>
    </div>
  );
}
