import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt = "Bobbetjes — Hét AI-Softwarebedrijf in 8-Bit Stijl";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Re-use the same OG image for Twitter
export { default } from "./opengraph-image";
