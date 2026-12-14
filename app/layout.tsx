import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getUser } from "@/lib/session";
import ReviewReminder from "@/components/ReviewReminder";

export const metadata: Metadata = {
  title: "Flashcards",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  // Home-screen app on iPhone (needed for notifications there)
  appleWebApp: { capable: true, title: "Flashcards", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en">
      <body>
        {/* Fixed full-screen frame: the page itself never scrolls; each page fits inside. */}
        <main className="mx-auto flex h-dvh w-full max-w-2xl flex-col overflow-hidden px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pt-6">
          {children}
        </main>
        {user && <ReviewReminder />}
      </body>
    </html>
  );
}
