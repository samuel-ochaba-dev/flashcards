import { XIcon } from "./icons";

// Shared look for every popup: panel + header (icon tile, title, subtitle, close) + tinted footer bar.
export const dialogClass = (width = "max-w-sm", place = "m-auto") =>
  `${place} w-[calc(100%-1.5rem)] ${width} overflow-hidden rounded-3xl sheet p-0 ring-1 ring-line backdrop:bg-[#0b0c1a]/50 backdrop:backdrop-blur-[3px]`;

export type Tone = "brand" | "amber" | "rose" | "emerald" | "slate";

const TONES: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25",
  amber: "bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25",
  rose: "bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25",
  slate: "bg-surface-2 text-muted ring-line",
};

export function IconTile({ tone = "brand", children, size = "h-10 w-10" }: { tone?: Tone; children: React.ReactNode; size?: string }) {
  return (
    <span aria-hidden className={`grid ${size} shrink-0 place-items-center rounded-xl text-lg ring-1 ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function DialogHeader({
  icon,
  tone,
  title,
  subtitle,
  onClose,
}: {
  icon?: React.ReactNode;
  tone?: Tone;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-5 pt-5 pb-4">
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[17px] leading-tight font-bold">{title}</h2>
        {subtitle && <div className="mt-0.5 truncate text-sm text-muted">{subtitle}</div>}
      </div>
      {onClose && (
        <button type="button" className="btn-icon -mr-2 h-10 w-10 self-start" aria-label="Close" onClick={onClose}>
          <XIcon />
        </button>
      )}
    </div>
  );
}

export function DialogFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center gap-2 border-t border-line bg-surface-2 px-5 py-3.5 ${className}`}>{children}</div>;
}
