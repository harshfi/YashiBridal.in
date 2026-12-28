import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "cloudinary", "@prisma/client", "@prisma/adapter-pg"],
  transpilePackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@repo/config",
    "@repo/database",
    "@repo/services",
    "@repo/types",
    "@repo/utils",
    "@repo/validators",
  ],
  images: {
    unoptimized: true, // Cloudinary delivers pre-optimized f_auto,q_auto,w_* assets cleanly without double optimization
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https://res.cloudinary.com data: blob:; media-src 'self' https://res.cloudinary.com blob:; connect-src 'self' https://res.cloudinary.com; frame-ancestors 'none';",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
