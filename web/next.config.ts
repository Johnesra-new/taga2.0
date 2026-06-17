import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
    // Allow data: URIs for Base64 encoded product images
    dangerouslyAllowSVG: true,
    unoptimized: false,
  },
};

export default nextConfig;
