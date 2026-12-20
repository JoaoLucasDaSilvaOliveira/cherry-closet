/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["sharp", "web-push"],
  images: {
    unoptimized: true,
  },
  async headers() {
    const csp =
      "default-src 'self'; script-src 'self' 'unsafe-inline'" +
      (process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'") +
      "; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'";
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Content-Security-Policy",
            value: csp,
          },
        ],
      },
      // Same cache policy as the original server: public files for one day,
      // HTML pages and root scripts always fresh. API responses set their own.
      {
        source: "/:path((?!_next/|api/|uploads/).*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      ...[
        "/",
        "/admin",
        "/peca/:id",
        "/evento/:id",
        "/favoritos",
        "/vendidas",
        "/bio",
        "/drops",
        "/descobrir",
        "/offline.html",
        "/sw.js",
        "/kuromi.js",
      ].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store" }],
      })),
      ...["/robots.txt", "/sitemap.xml", "/llms.txt"].map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
          },
        ],
      })),
    ];
  },
};

export default nextConfig;
