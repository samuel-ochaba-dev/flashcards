import BackLink from "./BackLink";

// Top of an inner screen: back button, optional tile, eyebrow + title, actions on the right.
export default function PageHeader({
  back,
  eyebrow,
  title,
  subtitle,
  tile,
  actions,
}: {
  back: string;
  eyebrow: string;
  title: string;
  subtitle?: string | null;
  tile?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex shrink-0 items-center gap-3" title={subtitle ? `${title}\n${subtitle}` : title}>
      <BackLink href={back} />
      {tile}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] leading-4 font-bold tracking-[0.08em] text-muted uppercase">{eyebrow}</p>
        <h1 className="truncate text-lg leading-tight font-bold sm:text-xl">{title}</h1>
      </div>
      {actions && <div className="-mr-1 flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}
