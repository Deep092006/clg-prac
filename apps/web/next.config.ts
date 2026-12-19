import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@placepath/shared"],
  // in production the api lives on its own vercel project;
  // proxy /api through this domain so cookies stay first-party
  async rewrites() {
    if (!process.env.BACKEND_URL) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL}/api/:path*`,
      },
    ];
  },
  webpack: (config) => {
    // shared package uses .js extensions (NodeNext), map them to .ts
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
