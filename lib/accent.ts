// Every deck gets its own color (picked from its id, so it never changes), like labels on a board.
// All are dark enough for white text on top.
const ACCENTS = [
  "#6761f4", // violet (brand)
  "#059669", // emerald
  "#d97706", // amber
  "#e11d48", // rose
  "#0284c7", // sky
  "#c026d3", // fuchsia
  "#0d9488", // teal
  "#ea580c", // orange
];

export function accentFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}

// First letter (or digit) of a title, for the colored tile.
export function initialOf(title: string): string {
  return (title.match(/[\p{L}\p{N}]/u)?.[0] ?? "#").toUpperCase();
}
