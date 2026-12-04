const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { chromium } = require('playwright-core')

const root = path.join(__dirname, 'public')
const evidenceDir = path.join(__dirname, 'evidence')
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const label = process.argv[2] || 'baseline'
const mode = process.argv[3] || 'delay'
const port = 4024
const origin = `http://127.0.0.1:${port}`

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png'
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, origin)
  const pathname = decodeURIComponent(requestUrl.pathname)
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
  const targetPath = path.resolve(root, relativePath)

  if (!targetPath.startsWith(root + path.sep) && targetPath !== root) {
    response.writeHead(403).end('Forbidden')
    return
  }

  fs.readFile(targetPath, (error, data) => {
    if (error) {
      response.writeHead(404).end('Not found')
      return
    }

    response.writeHead(200, {
      'content-type': contentTypes[path.extname(targetPath)] || 'application/octet-stream',
      'cache-control': 'no-store'
    })
    response.end(data)
  })
})

const listen = () => new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(port, '127.0.0.1', resolve)
})

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

;(async () => {
  await listen()

  const browser = await chromium.launch({
    executablePath: edgePath,
    headless: true
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  })
  const browserMessages = []
  page.on('console', message => {
    if (message.type() === 'error' || message.type() === 'warning') {
      browserMessages.push({ type: message.type(), text: message.text() })
    }
  })
  page.on('pageerror', error => {
    browserMessages.push({ type: 'pageerror', text: error.message })
  })
  page.on('response', response => {
    if (response.status() >= 400) {
      browserMessages.push({
        type: 'http',
        status: response.status(),
        text: response.url()
      })
    }
  })

  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())

    if (request.resourceType() === 'document' && url.pathname === '/') {
      const response = await route.fetch()
      let html = await response.text()
      html = html.replace(
        /<link rel="stylesheet" href="\/css\/index\.css\?v=5\.7\.3"([^>]*)>/,
        '<link rel="stylesheet" href="/css/index.css?v=5.7.3"$1 media="print" onload="this.media=\'all\'">'
      )
      await route.fulfill({
        response,
        body: html,
        headers: {
          ...response.headers(),
          'cache-control': 'no-store',
          'content-type': 'text/html; charset=utf-8'
        }
      })
      return
    }

    if (request.resourceType() === 'stylesheet' && url.pathname === '/css/index.css') {
      if (mode === 'timeout') {
        await route.abort('failed')
        return
      }
      await delay(1500)
    }

    await route.continue()
  })

  await page.goto(origin + '/', { waitUntil: 'commit' })
  await delay(mode === 'timeout' ? 100 : 450)

  const earlyState = await page.evaluate(() => {
    const body = document.body
    const nav = document.querySelector('#nav')
    return {
      bodyClass: body ? body.className : null,
      bodyVisibility: body ? getComputedStyle(body).visibility : null,
      mainCssLoaded: Array.from(document.styleSheets).some(sheet => {
        return sheet.href && sheet.href.includes('/css/index.css')
      }),
      navDisplay: nav ? getComputedStyle(nav).display : null,
      navHeight: nav ? nav.getBoundingClientRect().height : null,
      htmlClass: document.documentElement.className
    }
  })

  await page.screenshot({
    path: path.join(evidenceDir, `${label}-early.png`),
    fullPage: false
  })

  await delay(mode === 'timeout' ? 3300 : 1800)
  const readyState = await page.evaluate(() => {
    const body = document.body
    const nav = document.querySelector('#nav')
    return {
      bodyClass: body ? body.className : null,
      bodyVisibility: body ? getComputedStyle(body).visibility : null,
      mainCssLoaded: Array.from(document.styleSheets).some(sheet => {
        return sheet.href && sheet.href.includes('/css/index.css')
      }),
      navDisplay: nav ? getComputedStyle(nav).display : null,
      navHeight: nav ? nav.getBoundingClientRect().height : null,
      htmlClass: document.documentElement.className
    }
  })

  await page.screenshot({
    path: path.join(evidenceDir, `${label}-ready.png`),
    fullPage: false
  })

  fs.writeFileSync(
    path.join(evidenceDir, `${label}-state.json`),
    JSON.stringify({ mode, earlyState, readyState, browserMessages }, null, 2)
  )

  process.stdout.write(JSON.stringify({ mode, earlyState, readyState, browserMessages }, null, 2))

  await browser.close()
  await new Promise(resolve => server.close(resolve))
})().catch(async error => {
  console.error(error)
  await new Promise(resolve => server.close(resolve))
  process.exitCode = 1
})
