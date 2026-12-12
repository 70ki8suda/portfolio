// Run from the repo root against the river Vite dev server. Replay the same
// Blender camera and animation clock without shipping controls in the client.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// node scripts/river/inspect.mjs .dream-loop/quay --quay [--film]
// A second, Blender-independent pass walks at 1.37 m/s, turns towards the
// directory, follows the overhead formation and approaches the water garden.
function quayPass() {
  const keys = [
    [0, 0.19, 0.077], [1.8, 0.16, 0.065], [3.6, -0.52, -0.115],
    [4.4, -0.56, -0.13], [5.7, 0.32, 0.39], [6.5, 0.65, 0.77],
    [7.45, 0.95, 0.64], [8.8, 0.56, 0.23], [10, 0.1, 0.074],
    [12, 0.025, 0.085], [14, 0.015, 0.13],
  ]
  return Array.from({ length: 14 * 24 + 1 }, (_, i) => {
    const t = i / 24
    const end = keys.findIndex(([time], k) => k > 0 && time >= t)
    const [a, y, p] = keys[end - 1]
    const [b, ey, ep] = keys[end]
    const ease = 0.5 - 0.5 * Math.cos((Math.PI * (t - a)) / (b - a))
    const yaw = y + (ey - y) * ease
    const pitch = p + (ep - p) * ease
    return {
      eye: [1.15 - 0.043 * t, 1.62 + 0.018 * Math.sin(10 * t), -5.96 - t * 1.37],
      direction: [
        -Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(yaw) * Math.cos(pitch),
      ],
      fov: 58,
    }
  })
}

// --details records the same sightlines at table height and from across
// the rover lane. Use the ends of each shot to check contacts and occlusion.
function details() {
  const frames = []
  function shot(seconds, from, to, aimFrom, aimTo, fov) {
    for (let i = 0; i < seconds * 24; i++) {
      const u = i / (seconds * 24 - 1)
      const t = 0.7 * u + 0.15 * (1 - Math.cos(Math.PI * u))
      const mix = (a, b) => a.map((v, k) => v + (b[k] - v) * t)
      const eye = mix(from, to)
      const direction = mix(aimFrom, aimTo).map((v, k) => v - eye[k])
      frames.push({ eye, direction, fov })
    }
  }
  shot(4, [1.21,1.52,-4.37], [2.77,1.45,-6.38], [7.92,1.69,-7.69], [8.19,1.64,-7.29], 47)
  shot(3, [4.16,1.29,-5.51], [4.37,1.44,-6.47], [5.28,0.89,-5.8], [5.35,0.98,-5.9], 42)
  shot(4, [2.08,1.18,-14.5], [1.95,1.15,-17.54], [4.78,1.12,-16.67], [4.58,0.805,-16.92], 49)
  shot(3, [3.51,1.48,-20.2], [3.1,1.65,-22.04], [5.42,1.08,-21.92], [6.41,1.42,-21.94], 51)
  shot(5, [1.43,1.58,-29.62], [0.89,1.44,-32.19], [-1.41,0.59,-32], [-1.83,0.77,-32.14], 48)
  return frames
}

const quay = process.argv.includes('--quay')
const close = process.argv.includes('--details')
const frames = close ? details() : quay
  ? quayPass()
  : JSON.parse(readFileSync('.dream-loop/path.json', 'utf8'))
const out = process.argv[2] || '.dream-loop/current'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.route('**/city.js*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const hook = 'renderer.setAnimationLoop('
    if (!source.includes(hook)) throw new Error('Missing Three animation loop')
    const body =
      source.replace(hook, 'void (') +
      `
   Promise.all([loaded,ready]).then(()=>{
    window.scout=({eye,direction,fov,seconds})=>{
     const p=camera.position.fromArray(eye)
     camera.lookAt(new T.Vector3(...direction).add(p))
     camera.fov=fov
     camera.updateProjectionMatrix()
     renderAt(seconds)
     return canvas.toDataURL('image/jpeg',.956)
    }
   })`
    await route.fulfill({ response, body })
  })
  await page.goto('http://localhost:4668/', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.scout !== undefined)
  const indexes = process.argv.includes('--film')
    ? frames.map((_, i) => i)
    : close ? [0,95,96,167,168,224,263,264,335,336,455]
    : quay
      ? [0, 38, 84, 109, 137, 154, 189, 222, 263, 309, 336]
      : [0, 36, 72, 108, 144]
  for (const i of indexes) {
    const url = await page.evaluate((params) => window.scout(params), {
      ...frames[i],
      seconds: i / 24,
    })
    writeFileSync(
      join(out, i + '.jpg'),
      Buffer.from(url.split(',')[1], 'base64'),
    )
  }
  if (errors.length) throw new Error(errors.join('\n'))
  console.log('Captured', indexes.length, 'frames in', out)
} finally {
  await browser.close()
}
