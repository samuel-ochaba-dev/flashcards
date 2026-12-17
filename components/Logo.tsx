// Brand mark (same drawing as the app icon): two index cards on ink, the front one with its ember header rule.
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[#1a1916] shadow-[0_0_0_1px_var(--line)] ${className}`} aria-hidden="true">
      <svg viewBox="0 0 512 512" className="h-full w-full">
        <rect x="102" y="142" width="260" height="176" rx="22" fill="#fbfaf6" fillOpacity="0.24" transform="rotate(-8 232 230)" />
        <g transform="rotate(4 274 284)">
          <rect x="144" y="196" width="260" height="176" rx="22" fill="#fbfaf6" />
          <rect x="172" y="234" width="204" height="14" rx="7" fill="#c2561b" />
          <rect x="172" y="282" width="204" height="9" rx="4.5" fill="#1a1916" fillOpacity="0.16" />
          <rect x="172" y="320" width="130" height="9" rx="4.5" fill="#1a1916" fillOpacity="0.16" />
        </g>
      </svg>
    </span>
  );
}

export default function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-10 w-10" : "h-8 w-8"} />
      <span className={`font-display font-medium tracking-[-0.02em] ${size === "lg" ? "text-[26px]" : "text-[21px]"}`}>Flashcards</span>
    </span>
  );
}
