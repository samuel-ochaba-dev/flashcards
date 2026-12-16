import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Big decks (create / edit / JSON import) are sent to a server action in one go.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // The deck list used to live at /cards.
  async redirects() {
    return [{ source: "/cards", destination: "/", permanent: true }];
  },
};

export default nextConfig;
