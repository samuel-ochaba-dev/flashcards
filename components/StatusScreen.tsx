import Link from "next/link";
import Logo from "./Logo";

// Full-screen message (not found, error): logo on top, a centered card with an emblem, text and actions.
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
      <Link href="/" className="shrink-0 self-start rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25">
        <Logo />
      </Link>
      <div className="flex min-h-0 flex-1 items-center justify-center py-4">
        <div className="card flex w-full max-w-md flex-col items-center px-6 py-10 text-center sm:px-10">
          {emblem}
          <h1 className="mt-5 text-2xl font-bold">{title}</h1>
          <p className="mt-2 text-muted">{text}</p>
          <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">{children}</div>
        </div>
      </div>
    </div>
  );
}
