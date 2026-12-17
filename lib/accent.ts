// Every deck gets its own colour (picked from its id, so it never changes), like the cloth spine of a book.
// Muted, ink-like tones: they read on paper and in dark mode, and never shout.
const ACCENTS = [
  "#5b6b9a", // slate blue
  "#4f7a5f", // sage
  "#b0703a", // ochre
  "#a5524e", // clay
  "#7a5c8f", // plum
  "#3f7f86", // teal
  "#8a7a4a", // olive gold
  "#6b6b73", // graphite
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
