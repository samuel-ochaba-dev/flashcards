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
    <div className="inline-flex rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={(e) => {
            e.currentTarget.blur(); // so Space/Enter go to the study shortcuts, not this button
            onChange(o.value);
          }}
          className={`min-h-10 rounded-lg px-5 text-sm font-medium transition ${
            value === o.value
              ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-950 dark:text-white"
              : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
