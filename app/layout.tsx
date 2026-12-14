import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { getUser } from "@/lib/session";
import ReviewReminder from "@/components/ReviewReminder";
import { ConfirmProvider } from "@/components/Confirm";

// The app's typeface (self-hosted by Next.js; no requests to Google from the browser).
const figtree = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "Flashcards",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  // Home-screen app on iPhone (needed for notifications there)
  appleWebApp: { capable: true, title: "Flashcards", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c10" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        <ConfirmProvider>
          {/* Fixed full-screen frame: the page itself never scrolls; each page fits inside. */}
          <main className="mx-auto flex h-dvh w-full max-w-5xl flex-col overflow-hidden px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-6">
            {children}
          </main>
          {user && <ReviewReminder />}
        </ConfirmProvider>
      </body>
    </html>
  );
}
