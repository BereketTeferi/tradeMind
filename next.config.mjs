/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // for future screenshot uploads
    },
  },
  images: {
    remotePatterns: [
      // Future: S3, Cloudinary etc.
      { protocol: 'https', hostname: '**' },
    ],
  },
  // Future-proof: Server external packages for Prisma in serverless
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
};

export default nextConfig;
