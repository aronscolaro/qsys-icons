import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = ['NOTICE', 'LICENSE', 'LUCIDE-LICENSE.txt', 'THIRD-PARTY-NOTICES.txt']
  .map((file) => readFileSync(new URL(file, import.meta.url), 'utf8').trim())
  .join('\n\n')

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'embed-distribution-notices',
      transformIndexHtml() {
        return [{
          tag: 'script',
          attrs: { type: 'text/plain', id: 'distribution-notices' },
          children: notices,
          injectTo: 'body',
        }]
      },
    },
  ],
  esbuild: { jsx: 'automatic' },
  build: { outDir: 'offline' },
})
