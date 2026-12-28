import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/components', '/dashboards', '/appearance', '/phone'].map((path) => ({ url: `https://glass-kit-demo.vercel.app${path}` }))
}
