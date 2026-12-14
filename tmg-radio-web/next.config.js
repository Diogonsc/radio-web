/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  // Nunca cachear API/stream/now-playing no service worker (FE-11).
  runtimeCaching: [
    {
      urlPattern: /\/api\/.*/i,
      handler: 'NetworkOnly',
    },
  ],
});

const nextConfig = {
  reactStrictMode: true,
  // Build standalone p/ Docker (server.js mínimo, usuário não-root).
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
  async rewrites() {
    // Proxy de conveniência; o front chama a API via NEXT_PUBLIC_API_URL
    // (lib/config.ts) de forma consistente, inclusive RSS/áudio de podcast.
    return [
      {
        source: '/api/:path*',
        destination: `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002').replace(/\/+$/, '')}/api/:path*`,
      },
    ];
  },
};

module.exports = withPWA(nextConfig);
