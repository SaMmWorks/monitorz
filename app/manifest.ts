import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Period Tracker',
    short_name: 'Cycle',
    description: 'Track your cycle on a calendar and note how you feel right now.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f3ecdf',
    theme_color: '#f3ecdf',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
