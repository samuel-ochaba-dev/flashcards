import Link from "next/link";
import StatusScreen from "@/components/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      emblem={
        <span className="font-display text-[88px] leading-none font-light tracking-[-0.05em] text-faint italic">404</span>
      }
      title="Page not found"
      text="This deck or page doesn't exist, or it was deleted."
    >
      <Link href="/" className="btn btn-primary rounded-full">
        Back to your decks
      </Link>
    </StatusScreen>
  );
}
