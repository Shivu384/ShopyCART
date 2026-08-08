import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output copies only the minimum needed files into .next/standalone.
  // This reduces the production Docker image size significantly (~150MB vs ~500MB).
  output: "standalone",
  images: {
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/**", // Allow any asset path locally
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/**", // Allow any asset path locally
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
