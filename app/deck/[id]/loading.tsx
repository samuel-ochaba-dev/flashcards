import Skeleton from "@/components/Skeleton";

// Deck screens (study / edit) placeholder while they load: same shapes as the study screen.
export default function Loading() {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col" aria-busy="true" aria-label="Loading">
      <div className="flex shrink-0 items-center gap-3.5">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-2.5 w-16 rounded-full" />
          <Skeleton className="h-6 w-44" />
        </div>
      </div>
      <Skeleton className="mt-5 mb-4 h-[3px] shrink-0 rounded-full" />
      <div className="card-raised flex min-h-0 flex-1 flex-col rounded-[28px] px-6 pt-5 sm:px-10 sm:pt-7">
        <div className="flex justify-between border-b border-line pb-3.5">
          <Skeleton className="h-3 w-20 rounded-full" />
          <Skeleton className="h-3 w-10 rounded-full" />
        </div>
        <div className="mx-auto my-auto w-full max-w-sm space-y-3">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mx-auto h-6 w-2/3" />
        </div>
      </div>
      <Skeleton className="mt-4 h-13 shrink-0 rounded-full" />
    </div>
  );
}
