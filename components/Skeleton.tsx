// Grey placeholder block that gently pulses while a screen loads.
export default function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-ink/[0.07] ${className}`} />;
}
