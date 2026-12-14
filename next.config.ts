import type { NextConfig } from "next";

const apiUrl = process.env.API_URL || "http://localhost:5000";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // Express API proxy — but Better Auth + Next auth routes
    // (/api/auth/*, /api/pin-login, /api/admin-manage) stay in Next.js.
    return [
      {
        source: "/api/:path((?!auth/|pin-login|admin-manage).*)",
        destination: `${apiUrl}/api/:path`,
      },
    ];
  },
};

export default nextConfig;
