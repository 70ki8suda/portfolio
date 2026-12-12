// A local contact sheet. The camera harness is injected only in this browser.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const views = JSON.parse(await readFile('scripts/river/views.json', 'utf8'))
const names = new Set()
let previousTime = 0
for (const view of views) {
  if (!/^[a-z0-9-]+$/.test(view.id) || names.has(view.id))
    throw Error('Invalid or duplicate camera id')
  if (!Number.isFinite(view.seconds) || view.seconds < previousTime)
    throw Error('Use ascending camera times')
  names.add(view.id)
  previousTime = view.seconds
}
const out = resolve('.dream-loop/review')
const capture = process.argv.includes('--capture')
await mkdir(out, { recursive: true })
const errors = []
const rows = []
const server = await createServer({
  root: 'experiments/river',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, open: false },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: process.env.RIVER_BROWSER || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.push(r.url())
  })
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.route('**/city.js*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const hook = 'renderer.setAnimationLoop('
    if (!source.includes(hook)) {
      errors.push('No animation loop to freeze')
      return route.abort()
    }
    const body =
      source.replace(hook, 'void (') +
      `
      let tick = -1
      renderer.info.autoReset = false
      window.riverShot = ({eye, target, fov, seconds}) => {
        camera.position.fromArray(eye)
        camera.lookAt(...target)
        camera.fov = fov
        camera.updateProjectionMatrix()
        while (tick < seconds * 24) moveCat(++tick / 24)
        renderer.info.reset()
        renderAt(seconds)
        const {calls,triangles}=renderer.info.render
        return {url:canvas.toDataURL('image/webp', .9), calls, triangles}
      }`
    await route.fulfill({ response, body })
  })
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await page.waitForSelector('body[data-ready]', {
    state: 'attached',
    timeout: 30000,
  })
  for (const view of views) {
    const [width, height] = view.size || [960, 540]
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      ([w, h]) => {
        const canvas = document.querySelector('canvas')
        return canvas.width === w && canvas.height === h
      },
      [width, height],
    )
    const { url, calls, triangles } = await page.evaluate(
      (v) => window.riverShot(v),
      view,
    )
    if (view.id === 'shop-sill') {
      // A single reference frame misses z-fighting. With time frozen, slide
      // diagonally by 0.25 mm twice and count bright/dark reversals on the sill.
      const flashes = await page.evaluate(({ eye, target, ...view }) => {
        const canvas = document.querySelector('canvas')
        const strip = document.createElement('canvas')
        strip.width = canvas.width
        strip.height = Math.floor(canvas.height / 4)
        const ctx = strip.getContext('2d', { willReadFrequently: true })
        const [a, b, c] = [0, 0.00025, 0.0005].map((d) => {
          const shift = ([x, y, z]) => [x + d, y, z + d]
          window.riverShot({ ...view, eye: shift(eye), target: shift(target) })
          ctx.drawImage(canvas, 0, 0)
          return ctx.getImageData(0, 0, strip.width, strip.height).data
        })
        let count = 0
        for (let i = 1; i < b.length; i += 4) {
          // Green is a useful proxy for luminance on the neutral trim.
          if (b[i] > Math.max(a[i], c[i]) + 40 || b[i] < Math.min(a[i], c[i]) - 40) count++
        }
        return count
      }, view)
      console.log('Shop sill reversals:', flashes)
      if (flashes > 100) errors.push('Check shop sill for overlapping faces')
    }
    const file = view.id + '.webp'
    await writeFile(out + '/' + file, Buffer.from(url.split(',')[1], 'base64'))
    const ref = capture
      ? url
      : 'data:image/webp;base64,' +
        (await readFile('scripts/river/reference/' + file)).toString('base64')
    const stats = await page.evaluate(
      async ({ url, ref, width, height }) => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        async function pixels(src) {
          const image = new Image()
          image.src = src
          await image.decode()
          if (image.width !== width || image.height !== height)
            throw Error('Camera dimensions changed')
          ctx.drawImage(image, 0, 0)
          return ctx.getImageData(0, 0, width, height).data
        }
        const before = await pixels(ref),
          after = await pixels(url)
        let changed = 0,
          sum = 0,
          squares = 0
        for (let i = 0; i < after.length; i += 4) {
          const level = (after[i] + after[i + 1] + after[i + 2]) / 3
          sum += level
          squares += level * level
          const delta =
            Math.abs(before[i] - after[i]) +
            Math.abs(before[i + 1] - after[i + 1]) +
            Math.abs(before[i + 2] - after[i + 2])
          if (delta > 72) changed++
        }
        const n = width * height
        return {
          changedPct: +((100 * changed) / n).toFixed(2),
          contrast: +Math.sqrt(
            Math.max(0, squares / n - (sum / n) ** 2),
          ).toFixed(1),
        }
      },
      { url, ref, width, height },
    )
    const bad =
      !calls || !triangles || stats.contrast < 8 || stats.changedPct > 5
    if (bad) errors.push(view.id + ': check contrast, geometry or visual drift')
    console.log(view.id, stats, calls, triangles)
    rows.push({ view, stats, calls, triangles, bad, ref, url })
  }
  const meta = {
    revision: execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim(),
    browser: browser.version(),
    mode: capture ? 'capture' : 'compare',
    errors,
    views: rows.map(({ ref, url, ...record }) => record),
  }
  const escapeText = (text) =>
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  await writeFile(out + '/review.json', JSON.stringify(meta, null, 2))
  await writeFile(
    out + '/index.html',
    `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>水庭区　定点比較</title>
<style>
body{margin:auto;max-width:1050px;padding:4vw;background:#142124;color:#f8f5eb;font:16px/1.6 system-ui}
figure{margin:3em 0}figcaption{margin-bottom:.75em}strong{color:#fba}
div{display:grid;place-items:center;position:relative;--cut:50%}
img{grid-area:1/1;max-width:100%;max-height:80vh}div{width:fit-content;max-width:100%;margin:auto;grid-template-columns:minmax(0,1fr)}div::after{content:"";position:absolute;top:0;bottom:0;left:var(--cut);border-left:1px solid white}img+img{clip-path:inset(0 0 0 var(--cut))}
input{width:100%;height:32px;accent-color:#a3dcd0;cursor:ew-resize}
</style><h1>水庭区　定点比較</h1>${meta.revision.slice(0, 8)} · ${meta.browser}
<p>${capture ? '撮影のみ。比較は未実施です。' : '左が基準、右が今回。スライダーで境界を動かせます。'}</p>
${rows
  .map(
    ({ view, ref, url, stats, bad, calls, triangles }) => `<figure>
<figcaption>${bad ? '<strong>要確認</strong> ' : ''}${view.id}　${escapeText(view.check)}<br>
変化 ${stats.changedPct}%　描画 ${calls} 回　${triangles.toLocaleString()} 三角形</figcaption>
<div><img alt="基準" src="${ref}"><img alt="今回" src="${url}"></div>
<input type="range" aria-label="${view.id}の比較位置" oninput="this.previousElementSibling.style.setProperty('--cut',this.value+'%')">
</figure>`,
  )
  .join('')}`,
  )
  console.log(pathToFileURL(out + '/index.html').href)
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser?.close()
  await server.close()
}
