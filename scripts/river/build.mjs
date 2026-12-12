import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// Both locales share one set of fingerprinted models, shaders and textures.
const outDir = resolve('public/mizuniwa')
await build({
  root: 'experiments/river', base: '/mizuniwa/',
  build: { target: 'es2022', outDir, emptyOutDir: true },
})
const html = await readFile(outDir + '/index.html', 'utf8')
await mkdir('public/en/mizuniwa', { recursive: true })
await writeFile('public/en/mizuniwa/index.html', html.replace('lang="ja"', 'lang="en"'))
