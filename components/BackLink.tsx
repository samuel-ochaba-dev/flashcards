import Link from "next/link";
import { ArrowLeftIcon } from "./icons";

// Back button: a small round hairline control.
export default function BackLink({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Back" className="btn-round">
      <ArrowLeftIcon />
    </Link>
  );
}
