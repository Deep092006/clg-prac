import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@placepath/shared"],
  webpack: (config) => {
    // shared package uses .js extensions (NodeNext), map them to .ts
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
