import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A lockfile in a parent directory makes Next.js infer the wrong workspace
  // root. Pin it to this project so Turbopack resolves modules from here.
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
