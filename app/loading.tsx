import Skeleton from "@/components/Skeleton";
import { LogoMark } from "@/components/Logo";

// Home placeholder while it loads: same shapes as the real screen, so nothing jumps.
export default function Loading() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 sm:gap-7" aria-busy="true" aria-label="Loading">
      <div className="flex shrink-0 items-center justify-between">
        <span className="flex items-center gap-2.5">
          <LogoMark />
          <Skeleton className="h-5 w-24" />
        </span>
        <span className="flex gap-1">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </span>
      </div>
      <div className="shrink-0 space-y-2">
        <Skeleton className="h-3 w-32 rounded-full" />
        <Skeleton className="h-9 w-64 sm:h-11" />
      </div>
      <Skeleton className="h-[188px] shrink-0 rounded-[22px] sm:h-[220px]" />
      <div className="flex shrink-0 items-end justify-between border-b border-line pb-3">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-hidden sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[96px] rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}
