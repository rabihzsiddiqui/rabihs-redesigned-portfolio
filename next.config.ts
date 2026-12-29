import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The tabs moved from About to Career. Links to one of them still work.
  async redirects() {
    return [{ source: "/about", has: [{ type: "query", key: "tab" }], destination: "/career", permanent: true }];
  },
};

export default nextConfig;
