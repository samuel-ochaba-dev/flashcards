import { useEffect, useRef, useState } from "react";

// How many fixed-height rows fit in the element `ref` points at (re-measured on resize).
// null until measured, so nothing flashes at the wrong size.
export function usePageSize(rowHeight: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize(Math.max(1, Math.floor(el.clientHeight / rowHeight)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rowHeight]);

  return [ref, size] as const;
}
