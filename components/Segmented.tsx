"use client";

// Two or three options, one chosen: a recessed track with a raised paper tab.
export default function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-ink/[0.05] p-1 ring-1 ring-line">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={(e) => {
              e.currentTarget.blur(); // so Space/Enter go to the study shortcuts, not this button
              onChange(o.value);
            }}
            className={`min-h-9 cursor-pointer rounded-full px-4.5 text-[13.5px] font-medium transition-[background-color,color,box-shadow] duration-200 ${
              on ? "bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--line)]" : "text-muted hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
