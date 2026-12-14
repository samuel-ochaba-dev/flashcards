import Link from "next/link";
import { ArrowLeftIcon } from "./icons";

// Back link; without a label it's a round icon button.
export default function BackLink({ href = "/", label }: { href?: string; label?: string }) {
  if (!label) {
    return (
      <Link href={href} className="btn-icon -ml-2.5" aria-label="Back">
        <ArrowLeftIcon />
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
    >
      <ArrowLeftIcon /> {label}
    </Link>
  );
}
