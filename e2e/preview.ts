import type { FullConfig } from '@playwright/test'
import { preview } from 'vite'

export default async function startPreview(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL
  if (!baseURL) throw new Error('Set a baseURL for the Playwright preview server.')

  const { hostname, port } = new URL(baseURL)
  // Close Vite directly so teardown works in Windows sandboxes.
  const server = await preview({
    preview: { host: hostname, port: Number(port), strictPort: true },
  })

  return () => server.close()
}
