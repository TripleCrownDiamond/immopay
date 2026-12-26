import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // `npm run build:serveur` prepares a self-contained folder for our own Node server.
  ...(process.env.CIBLE === "serveur" && {output: "standalone" as const, images: {unoptimized: true}}),
  poweredByHeader: false,
  async headers() {
    return [
      {source: "/:path*", headers: [
        {key: "X-Content-Type-Options", value: "nosniff"},
        {key: "X-Frame-Options", value: "DENY"},
        {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
        {key: "Strict-Transport-Security", value: "max-age=31536000"},
        {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"},
      ]},
      ...["/invitation/:path*", "/reinitialiser-mot-de-passe", "/verification"].map(source => ({
        source, headers: [{key: "Referrer-Policy", value: "no-referrer"}],
      })),
    ];
  },
};
export default nextConfig;
