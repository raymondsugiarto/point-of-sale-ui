import type { NextConfig } from "next";

// Where `/api/*` is forwarded. Production puts nginx (or another proxy) in front instead,
// so the browser always calls the API on the page's own origin.
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:3061";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server in .next/standalone — the Dockerfile's runner stage copies it.
  output: "standalone",
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_PROXY_TARGET}/api/:path*` }];
  },
};

export default nextConfig;
