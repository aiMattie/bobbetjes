import type { NextConfig } from "next";

// Cloudflare Pages sets CF_PAGES=1 during its build. There we produce a fully
// static export (the public, browser-only guest version); the two dynamic
// endpoints are served by Cloudflare Pages Functions in /functions. Elsewhere
// we keep the standalone server output.
const isCloudflare = !!process.env.CF_PAGES;

// Content Security Policy.
//
// 'unsafe-eval' is required by Phaser's shader/texture pipeline and is only
// granted in development; the production bundle runs without it. 'unsafe-inline'
// on styles covers Tailwind's injected style tags and the inline styles React
// sets for animations.
//
// connect-src is deliberately narrow: the browser talks to this origin only.
// LLM providers are reached through /api/llm/proxy, so an injected script
// cannot post a stolen API key to an arbitrary host.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self'",
  // The generated website preview is rendered in a sandboxed iframe from a
  // blob: URL, so it needs to be an allowed frame source.
  "frame-src 'self' blob:",
  "upgrade-insecure-requests",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig: NextConfig = {
  output: isCloudflare ? "export" : "standalone",
  // next/image optimisation needs a server; disable it for the static export.
  ...(isCloudflare ? { images: { unoptimized: true } } : {}),
  transpilePackages: ["phaser"],
  turbopack: {},
  // Never advertise the framework version to scanners.
  poweredByHeader: false,
  // A static export cannot emit headers — those deployments must set the same
  // headers at the CDN (see SECURITY.md).
  ...(isCloudflare
    ? {}
    : {
        async headers() {
          return [{ source: '/:path*', headers: securityHeaders }];
        },
      }),
  webpack: (config) => {
    // Phaser uses some Node.js modules that need to be handled in the browser
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };
    return config;
  },
};

export default nextConfig;
