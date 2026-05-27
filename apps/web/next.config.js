/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

    // Generate a secure Content Security Policy (CSP)
    // - default-src 'self': Restricts all resource loading to the same origin by default.
    // - script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval': Scalar is fully bundled locally,
    //   avoiding external CDNs (like cdn.jsdelivr.net). We allow 'unsafe-eval' and 'wasm-unsafe-eval'
    //   because Scalar's dynamic JS bundle and fast OpenAPI parser use WebAssembly/dynamic parsing.
    // - style-src 'self' 'unsafe-inline': Allows local CSS bundles and dynamic theme styling inside Scalar.
    // - connect-src 'self' [apiUrl] https:: Allows the Scalar console ("Try it out" feature) to run test requests.
    // - img-src 'self' data: https:: Safely permits local and external API logos/icons.
    const cspHeader = `
      default-src 'self';
      script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval';
      style-src 'self' 'unsafe-inline';
      connect-src 'self' ${apiUrl} https:;
      img-src 'self' data: https:;
      font-src 'self' data: https:;
      frame-src 'self';
      object-src 'none';
    `
      .replace(/\s{2,}/g, " ")
      .trim();

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;