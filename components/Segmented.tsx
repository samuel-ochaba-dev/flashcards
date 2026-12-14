"use client";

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
    <div className="inline-flex rounded-xl bg-ink/[0.05] p-1 ring-1 ring-line">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={(e) => {
            e.currentTarget.blur(); // so Space/Enter go to the study shortcuts, not this button
            onChange(o.value);
          }}
          className={`min-h-10 cursor-pointer rounded-lg px-5 text-sm font-semibold transition ${
            value === o.value ? "bg-surface text-ink shadow-[0_1px_3px_rgb(16_24_40/0.12)] ring-1 ring-line" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
