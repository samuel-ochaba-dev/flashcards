import type { MetadataRoute } from "next";

// Makes the app installable ("Add to Home Screen"), which iPhones need for notifications.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flashcards",
    short_name: "Flashcards",
    description: "Your flashcards, with reminders.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f9",
    theme_color: "#5246e5",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
