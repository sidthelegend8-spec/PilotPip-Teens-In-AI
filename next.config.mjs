// What a page may load and talk to: this site and nothing else. Next.js puts small scripts and styles inside finished
// pages, which is why both allow 'unsafe-inline'. Its development tools also need 'unsafe-eval'.
const pageRules = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

// The speech model runs in a worker, and a worker follows the rules sent with its own file. It may run WebAssembly, which
// pages may not, and it can reach this site only. A recording has nowhere else to go, even if our own code had a mistake.
const workerRules = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"];

const header = (key, value) => ({ key, value });
const FOREVER = header("Cache-Control", "public, max-age=31536000, immutable");
const FRESH = header("Cache-Control", "no-cache");

const everywhere = [
  header("Content-Security-Policy", pageRules.join("; ")),
  header("X-Content-Type-Options", "nosniff"),
  header("X-Frame-Options", "DENY"),
  header("Referrer-Policy", "strict-origin-when-cross-origin"),
  header("Permissions-Policy", "camera=(), microphone=(self), geolocation=(), payment=()"),
  header("Cross-Origin-Opener-Policy", "same-origin"),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: everywhere },
    { source: "/voice/worker.js", headers: [header("Content-Security-Policy", workerRules.join("; ")), FRESH] },
    { source: "/voice/download.js", headers: [FRESH] },
    // Both folders carry the version in their name, so what is in them never changes.
    { source: "/voice/model/:path*", headers: [FOREVER] },
    { source: "/voice/engine/:path*", headers: [FOREVER] },
  ],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
