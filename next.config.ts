import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  redirects: () => [
    { source: "/shop", destination: "/collections/all-products", permanent: false },
    { source: "/analyze", destination: "/pages/ai_demo", permanent: false },
    { source: "/dermatologist", destination: "/pages/ai_demo", permanent: false },
    { source: "/collections/all", destination: "/collections/all-products", permanent: false },
    { source: "/pages/privacy-policy-1", destination: "https://craftedforyou.shop/pages/privacy-policy-1", permanent: false },
    { source: "/pages/terms-of-service", destination: "https://craftedforyou.shop/pages/terms-of-service", permanent: false },
  ],
  headers: () => [
    {
      // The Claude sign-in page under /api/mcp sets its own, stricter headers.
      source: "/((?!api/mcp).*)",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default nextConfig;
