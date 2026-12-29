import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "pg",
    "cloudinary",
    "@prisma/client",
    "@prisma/adapter-pg",
    "@elastic/elasticsearch",
  ],
  transpilePackages: [
    "@repo/auth",
    "@repo/campaign-worker",
    "@repo/config",
    "@repo/database",
    "@repo/integrations",
    "@repo/services",
    "@repo/types",
    "@repo/utils",
    "@repo/validators",
  ],
  images: {
    unoptimized: true,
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
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https://res.cloudinary.com data: blob:; media-src 'self' https://res.cloudinary.com blob:; connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com; frame-ancestors 'none';",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
