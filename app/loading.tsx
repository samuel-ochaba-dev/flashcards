import Skeleton from "@/components/Skeleton";
import { LogoMark } from "@/components/Logo";

// Dashboard placeholder while it loads.
export default function Loading() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 sm:gap-5" aria-busy="true" aria-label="Loading">
      <div className="flex shrink-0 items-center justify-between">
        <span className="flex items-center gap-2.5">
          <LogoMark />
          <Skeleton className="h-5 w-28" />
        </span>
        <span className="flex gap-1.5">
          <Skeleton className="h-11 w-11" />
          <Skeleton className="h-11 w-11 rounded-full" />
        </span>
      </div>
      <Skeleton className="h-40 shrink-0 rounded-2xl sm:h-44" />
      <Skeleton className="h-6 w-32 shrink-0" />
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-hidden sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card flex h-[112px] items-center gap-4 p-4">
            <Skeleton className="h-12 w-12 shrink-0" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
