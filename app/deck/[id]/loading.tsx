import Skeleton from "@/components/Skeleton";

// Deck screens (study / edit) placeholder while they load.
export default function Loading() {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col" aria-busy="true" aria-label="Loading">
      <div className="flex shrink-0 items-center gap-3">
        <Skeleton className="h-10 w-10" />
        <Skeleton className="h-10 w-10" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-40" />
        </div>
      </div>
      <Skeleton className="mt-4 mb-3 h-2 shrink-0 rounded-full" />
      <div className="card min-h-0 flex-1 rounded-3xl p-6">
        <Skeleton className="h-6 w-24 rounded-full" />
        <div className="mx-auto mt-[18%] max-w-sm space-y-3">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="mx-auto h-5 w-2/3" />
        </div>
      </div>
      <Skeleton className="mt-3 h-13 shrink-0" />
    </div>
  );
}
