import { XIcon } from "./icons";

// Shared look for every popup: paper panel, serif title, hairline footer bar.
export const dialogClass = (width = "max-w-sm", place = "m-auto") =>
  `${place} w-[calc(100%-1.5rem)] ${width} overflow-hidden rounded-[24px] sheet p-0`;

export type Tone = "ink" | "ember" | "again" | "easy" | "slate";

const TONES: Record<Tone, string> = {
  ink: "bg-ink text-on-ink",
  ember: "bg-ember-soft text-ember",
  again: "bg-again-soft text-again",
  easy: "bg-easy-soft text-easy",
  slate: "bg-surface-2 text-ink-soft ring-1 ring-line",
};

export function IconTile({ tone = "slate", children, size = "h-10 w-10" }: { tone?: Tone; children: React.ReactNode; size?: string }) {
  return (
    <span aria-hidden className={`grid ${size} shrink-0 place-items-center rounded-full text-[17px] ${TONES[tone]}`}>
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
    <div className="flex items-start gap-3.5 px-6 pt-6 pb-4">
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <div className="min-w-0 flex-1 pt-0.5">
        <h2 className="truncate font-display text-[23px] leading-[1.15] font-medium tracking-[-0.015em]">{title}</h2>
        {subtitle && <div className="mt-1 truncate text-[13px] text-muted">{subtitle}</div>}
      </div>
      {onClose && (
        <button type="button" className="btn-icon -mt-1 -mr-2" aria-label="Close" onClick={onClose}>
          <XIcon />
        </button>
      )}
    </div>
  );
}

export function DialogFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center gap-2 border-t border-line bg-surface-2/60 px-6 py-4 ${className}`}>{children}</div>;
}
