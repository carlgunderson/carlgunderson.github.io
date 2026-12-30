// Build-time branding per reader instance: <head> placeholders in
// index.html (%NAME%) and the web app manifest. Runtime config (sources,
// write budget) lives in shared/instance.ts.
import { instanceById, type InstanceId } from './shared/instance'

export const instanceFromEnv = (env: string | undefined): InstanceId => (env === 'paige' ? 'paige' : 'carl')

const theme = {
  carl: { light: '#f7f6f2', dark: '#141413', icons: '/icons' },
  paige: { light: '#f6f0ea', dark: '#1d1a1f', icons: '/icons/paige' },
} satisfies Record<InstanceId, { light: string; dark: string; icons: string }>

const branding = (id: InstanceId) => {
  const { name, description } = instanceById[id]
  const { light, dark, icons } = theme[id]
  return {
    html: { NAME: name, DESCRIPTION: description, THEME_LIGHT: light, THEME_DARK: dark, ICONS: icons },
    manifest: {
      name,
      short_name: name,
      description,
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: light,
      theme_color: light,
      icons: [
        { src: `${icons}/icon-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${icons}/icon-512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${icons}/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: `${icons}/icon.svg`, sizes: 'any', type: 'image/svg+xml' },
      ],
    },
  }
}

export const brandings = { carl: branding('carl'), paige: branding('paige') }
