const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] })
  const page = await browser.newPage()
  page.on('dialog', (d) => d.accept().catch(() => {}))
  const logs = []
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message))
  await page.setViewport({ width: 1500, height: 950 })
  await page.goto('https://tapassio.pantek.ch/Dashboard/', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(2500)
  const btns = await page.$$('button')
  for (const b of btns) { const t = await b.evaluate((el) => el.innerText); if (/Sign in with DocPouch/i.test(t)) { await b.click(); break } }
  await sleep(6000)
  const inputs = await page.$$('input')
  if (inputs.length >= 2) { await inputs[0].click({ clickCount: 3 }); await inputs[0].type('admin'); await inputs[1].click({ clickCount: 3 }); await inputs[1].type('adminSecret') }
  const sub = await page.$('button[type=submit], input[type=submit]')
  if (sub) await sub.click()
  await sleep(9000)
  await page.goto('https://tapassio.pantek.ch/Dashboard/#/dataflow', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(8000)
  const btns2 = await page.$$('button')
  for (const b of btns2) { const t = await b.evaluate((el) => el.innerText); if (/Load Example/i.test(t)) { await b.click(); break } }
  await sleep(5000)
  await page.reload({ waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(15000)
  // Sunburst-Click testen: rechts außen am Rand (äußerer Ring)
  await page.evaluate(() => {
    const c = document.querySelector('.trace-sunburst canvas')
    if (c) c.scrollIntoView({ block: 'center' })
  })
  await sleep(800)
  const canvas = await page.evaluate(() => {
    const c = document.querySelector('.trace-sunburst canvas')
    if (!c) return null
    const r = c.getBoundingClientRect()
    return { x: r.left, y: r.top, w: r.width, h: r.height }
  })
  let result = { canvas }
  if (canvas) {
    // mehrere Klicks testen (rechts oben, oben, links), um verschiedene Segmente zu treffen
    const points = [
      { x: canvas.x + canvas.w * 0.92, y: canvas.y + canvas.h * 0.5 },  // rechts
      { x: canvas.x + canvas.w * 0.5, y: canvas.y + canvas.h * 0.08 },  // oben
      { x: canvas.x + canvas.w * 0.7, y: canvas.y + canvas.h * 0.25 },  // oben-rechts innen
    ]
    const states = []
    for (const p of points) {
      await page.mouse.click(p.x, p.y)
      await sleep(1200)
      const st = await page.evaluate(() => {
        const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.text === 'choose a factor…'))
        const detail = document.querySelector('.sunburst-detail')
        const graphNode = document.querySelector('.trace-graph .lg-node')
        return {
          sel: s ? s.value : null,
          detail: detail ? detail.innerText.slice(0, 80) : null,
          graph: graphNode ? graphNode.innerText.slice(0, 60) : null,
        }
      })
      states.push(st)
    }
    result.states = states
  }
  result.errors = logs.slice(0, 10)
  console.log(JSON.stringify(result, null, 2))
  await browser.close()
  process.exit(0)
})().catch((e) => { console.error('FATAL', e); process.exit(1) })
