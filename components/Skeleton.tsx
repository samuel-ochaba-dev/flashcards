// Placeholder block with a soft moving highlight while a screen loads.
export default function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton rounded-xl ${className}`} />;
}
