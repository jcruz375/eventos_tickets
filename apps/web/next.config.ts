import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@eventos/design-tokens', '@eventos/graphql'],
};

export default nextConfig;
