import Link from "next/link";
import Logo from "./Logo";

// Full-screen message (not found, error): logo on top, a quiet centred block with a big serif title.
export default function StatusScreen({
  emblem,
  title,
  text,
  children,
}: {
  emblem: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Link href="/" className="shrink-0 self-start rounded-xl">
        <Logo />
      </Link>
      <div className="page-in flex min-h-0 flex-1 flex-col items-center justify-center px-2 pb-10 text-center">
        {emblem}
        <h1 className="mt-6 font-display text-[34px] leading-tight font-medium tracking-[-0.02em] sm:text-[40px]">{title}</h1>
        <p className="mt-2 max-w-sm text-muted">{text}</p>
        <div className="mt-7 flex w-full max-w-xs flex-col gap-2 sm:w-auto sm:max-w-none sm:flex-row">{children}</div>
      </div>
    </div>
  );
}
