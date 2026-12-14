import { useEffect, useRef, useState } from "react";

// How many fixed-height rows fit in the element `ref` points at (re-measured on resize).
// With `minColumnWidth`, it's a grid: as many columns as fit that width, times the rows.
// null until measured, so nothing flashes at the wrong size.
export function usePageSize(rowHeight: number, minColumnWidth?: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<number | null>(null);
  const [columns, setColumns] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cols = minColumnWidth ? Math.max(1, Math.floor(el.clientWidth / minColumnWidth)) : 1;
      setColumns(cols);
      setSize(Math.max(1, Math.floor(el.clientHeight / rowHeight)) * cols);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rowHeight, minColumnWidth]);

  return [ref, size, columns] as const;
}
