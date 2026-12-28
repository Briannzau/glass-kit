import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  // The phone view embeds the dashboard in a same-origin iframe.
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] }]
  },
}

export default nextConfig
