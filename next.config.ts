import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Photos (resized in the browser) and small PDFs are sent to server actions; Vercel caps requests at ~4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
