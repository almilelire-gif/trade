import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // rss-parser y Prisma se ejecutan solo en el servidor (Node.js runtime).
  serverExternalPackages: ["rss-parser", "@prisma/client"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
