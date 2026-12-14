import Link from "next/link";
import { ArrowLeftIcon } from "./icons";

// Back button: a small raised square, like the rest of the app's controls.
export default function BackLink({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="Back"
      className="btn-icon h-10 w-10 bg-surface text-ink ring-1 ring-line shadow-[0_1px_2px_rgb(16_24_40/0.05)] hover:bg-surface-2"
    >
      <ArrowLeftIcon />
    </Link>
  );
}
