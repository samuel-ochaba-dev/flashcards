import BackLink from "./BackLink";

// Top of an inner screen: back, a small label over a serif title, actions on the right.
export default function PageHeader({
  back,
  eyebrow,
  title,
  subtitle,
  tile,
  actions,
}: {
  back: string;
  eyebrow: React.ReactNode;
  title: string;
  subtitle?: string | null;
  tile?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex shrink-0 items-center gap-3.5" title={subtitle ? `${title}\n${subtitle}` : title}>
      <BackLink href={back} />
      {tile}
      <div className="min-w-0 flex-1">
        <p className="eyebrow truncate">{eyebrow}</p>
        <h1 className="truncate font-display text-[22px] leading-tight font-medium tracking-[-0.015em] sm:text-[26px]">{title}</h1>
      </div>
      {actions && <div className="-mr-1 flex shrink-0 items-center gap-0.5">{actions}</div>}
    </header>
  );
}
