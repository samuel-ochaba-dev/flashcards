// Brand mark: two stacked cards on a violet gradient tile.
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center rounded-[11px] bg-linear-to-br from-brand-500 via-brand-600 to-fuchsia-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_4px_12px_-4px_rgb(82_70_229/0.6)] ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
        <rect x="4.2" y="5.2" width="11" height="14" rx="2.4" transform="rotate(-10 9.7 12.2)" fill="currentColor" opacity=".45" />
        <rect x="8.6" y="4" width="11" height="14" rx="2.4" transform="rotate(6 14.1 11)" fill="currentColor" />
        <rect x="11" y="8.4" width="5.4" height="1.6" rx=".8" transform="rotate(6 14.1 11)" fill="#5246e5" />
        <rect x="11" y="11.2" width="3.6" height="1.6" rx=".8" transform="rotate(6 14.1 11)" fill="#5246e5" opacity=".5" />
      </svg>
    </span>
  );
}

export default function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-11 w-11" : "h-9 w-9"} />
      <span className={`font-bold tracking-tight ${size === "lg" ? "text-2xl" : "text-xl"}`}>Flashcards</span>
    </span>
  );
}
