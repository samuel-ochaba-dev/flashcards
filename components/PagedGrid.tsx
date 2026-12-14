"use client";

import { useEffect, useState } from "react";
import { usePageSize } from "@/lib/usePageSize";
import Pager from "./Pager";

// Any list that must fit the screen: as many rows (and columns) as fit, pages for the rest. Never scrolls.
export default function PagedGrid<T>({
  items,
  rowHeight,
  minColumn,
  render,
  keyOf,
  startAt,
  className = "",
  gap = 8,
}: {
  items: T[];
  rowHeight: number; // px per row, including the gap
  minColumn?: number;
  render: (item: T, index: number) => React.ReactNode;
  keyOf: (item: T) => string;
  startAt?: number; // index of an item whose page should show first
  className?: string;
  gap?: number;
}) {
  const [ref, size, columns] = usePageSize(rowHeight, minColumn);
  const [page, setPage] = useState(0);
  const pages = size ? Math.max(1, Math.ceil(items.length / size)) : 1;
  const current = Math.min(page, pages - 1);
  const first = size ? current * size : 0;
  const shown = size ? items.slice(first, first + size) : [];

  useEffect(() => {
    if (size && startAt !== undefined && startAt >= 0) setPage(Math.floor(startAt / size));
  }, [size, startAt]);

  return (
    <>
      <div ref={ref} className={`min-h-0 flex-1 ${className}`}>
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: gap }}>
          {shown.map((item, i) => (
            <li key={keyOf(item)} style={{ height: rowHeight, paddingBottom: gap }}>
              {render(item, first + i)}
            </li>
          ))}
        </ul>
      </div>
      {pages > 1 && (
        <div className="mt-2 shrink-0">
          <Pager page={current} pages={pages} onChange={setPage} />
        </div>
      )}
    </>
  );
}
