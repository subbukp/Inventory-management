import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // API configuration
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/:path*`,
      },
    ];
  },
  
  // Image optimization
  images: {
    domains: ['avatars.slack-edge.com', 'secure.gravatar.com'],
  },
};

export default nextConfig;
