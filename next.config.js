/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  swcMinify: true,
  experimental: {
    serverActions: true,
    serverComponentsExternalPackages: ['@vercel/blob'],
  },
};

module.exports = nextConfig;
