"use client";

import { useLayoutEffect, useRef } from "react";

// Text that picks the biggest font size (between min and max px) at which it fits its box.
export default function FitText({
  text,
  className = "",
  min = 9,
  max = 30,
  align = "center",
}: {
  text: string;
  className?: string;
  min?: number;
  max?: number;
  align?: "center" | "start"; // start: top-left, for reading text rather than a card face
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const p = textRef.current;
    if (!box || !p) return;
    const fit = () => {
      let lo = min;
      // Never bigger than about a ninth of the width: big on a desk, calm on a phone.
      let hi = Math.max(min, Math.min(max, Math.floor(box.clientWidth / 9)));
      let best = min;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        p.style.fontSize = `${mid}px`;
        if (p.scrollHeight <= box.clientHeight && p.scrollWidth <= box.clientWidth) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      p.style.fontSize = `${best}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [text, min, max]);

  return (
    <div ref={boxRef} className={`flex min-h-0 w-full flex-1 overflow-hidden py-3 ${align === "center" ? "items-center justify-center" : "items-start justify-start"}`}>
      <p ref={textRef} className={`leading-[1.22] text-balance whitespace-pre-line [overflow-wrap:anywhere] ${className}`}>
        {text}
      </p>
    </div>
  );
}
