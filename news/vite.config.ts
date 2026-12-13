import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { brandings, instanceFromEnv } from './instance.config'

// CLOUDFLARE_ENV picks both the wrangler env (Worker, D1, domain) and the
// reader instance (sources, branding): `CLOUDFLARE_ENV=paige vite build`.
const instance = instanceFromEnv(process.env.CLOUDFLARE_ENV)
const brand = brandings[instance]

// Per-instance <head> values and web app manifest.
const branding = (): Plugin => ({
  name: 'instance-branding',
  transformIndexHtml: {
    order: 'pre',
    handler: html =>
      Object.entries({ ...brand.html, INSTANCE: instance }).reduce((out, [key, value]) => out.replaceAll(`%${key}%`, value), html),
  },
  generateBundle() {
    if (this.environment.name !== 'client') return
    this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(brand.manifest, null, 2) })
  },
  configureServer: server => {
    server.middlewares.use('/manifest.webmanifest', (_req, res) => {
      res.setHeader('content-type', 'application/manifest+json')
      res.end(JSON.stringify(brand.manifest))
    })
  },
})

export default defineConfig({
  define: { __INSTANCE__: JSON.stringify(instance) },
  plugins: [react(), cloudflare(), branding()],
})
