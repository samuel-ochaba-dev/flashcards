import Link from "next/link";
import StatusScreen from "@/components/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      emblem={
        <span className="bg-linear-to-br from-brand-500 to-fuchsia-600 bg-clip-text text-6xl leading-none font-extrabold tracking-tight text-transparent">
          404
        </span>
      }
      title="Page not found"
      text="This deck or page doesn't exist, or it was deleted."
    >
      <Link href="/" className="btn btn-primary">
        Back to your decks
      </Link>
    </StatusScreen>
  );
}
