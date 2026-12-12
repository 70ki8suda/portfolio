const en = document.documentElement.lang === 'en'
const labels = en ? ['Walk forward', 'Walk back'] : ['前進', '後退']
document.querySelectorAll('nav button').forEach((button, i) => button.setAttribute('aria-label', labels[i]))

const get = id => document.getElementById(id)
const track = get('track')
const estimate = get('estimate')
const count = get('count')
let lastUpdate = 0

function clock() {
  const seconds = Math.floor(performance.now() / 1000)
  get('elapsed').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  // An old estimate isn't useful if a request has stalled.
  if (performance.now() - lastUpdate > 3500) estimate.textContent = ''
}
const timer = setInterval(clock, 500)
const slow = setTimeout(() => { get('retry').style.display = 'inline-block' }, 30000)

function stage(number, text) {
  get('step').textContent = '0' + number + ' / 05'
  get('status').textContent = text
  clock()
}

const phases = {
  textures: [3, en ? 'Preparing surfaces' : '街の質感を整えています'],
  light: [4, en ? 'Preparing lighting' : '光と影を整えています'],
  reflections: [4, en ? 'Drawing reflections' : '水面の映り込みを描いています'],
  view: [5, en ? 'Drawing the first view' : '最初の景色を描いています'],
}

function progress(done, total) {
  // Counts refer to this phase only. Never infer GPU time from file speed.
  if (!total) {
    count.textContent = ''
    track.removeAttribute('aria-valuenow')
    track.style.removeProperty('--amount')
    return
  }
  const percent = Math.floor(100 * done / total)
  track.setAttribute('aria-valuenow', percent)
  track.style.setProperty('--amount', percent + '%')
  count.textContent = done + ' / ' + total
}

async function enter() {
  const { assets, settled, startup } = await import('./city.js')
  const start = performance.now()
  stage(2, en ? 'Loading scenery' : '街並みを読み込んでいます')
  assets.onProgress = (_, done, total) => {
    progress(done, total)
    lastUpdate = performance.now()
    const elapsed = (lastUpdate - start) / 1000
    const left = Math.ceil(elapsed * (total - done) / done)
    // The estimate covers files only. GPU setup depends on the device.
    if (done >= 4 && elapsed >= 1.5 && done < total) {
      estimate.textContent = en ? 'Files · about ' + left + 's left' : 'ファイル取得まで約' + left + '秒'
    }
    if (done === total) estimate.textContent = ''
  }
  startup.report = (task, done, total) => {
    const [number, title] = phases[task]
    if (get('status').textContent !== title) stage(number, title)
    estimate.textContent = ''
    progress(done, total)
  }
  try {
    await settled
    // Cover the first full render even when cached assets arrive together.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    document.body.dataset.ready = 'true'
    get('arrival').inert = true
    setTimeout(() => get('arrival').remove(), 600)
  } finally {
    assets.onProgress = undefined
    startup.report = () => {}
  }
}

enter().catch(error => {
  console.error(error)
  document.body.dataset.failed = 'true'
  get('status').textContent = en
    ? 'Could not load the scene. Check your connection and WebGL 2 support, then reload.'
    : '街を表示できませんでした。通信環境とWebGL 2の対応を確認し、再読み込みしてください。'
}).finally(() => {
  clearInterval(timer)
  clearTimeout(slow)
})
