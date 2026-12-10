'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {
  buildCriticalCssFallbacks,
  createFirstPaintStyle,
  createRetryAttribute
} = require('../scripts/common/firstPaintFallback')
const defaultConfig = require('../scripts/common/default_config')

test('keeps first paint fallback disabled in the default config', () => {
  assert.deepEqual(defaultConfig.first_paint_fallback, {
    enable: false
  })
  assert.equal(Object.hasOwn(defaultConfig, 'first_paint_guard'), false)
})

test('stays disabled unless first_paint_fallback.enable is true', () => {
  assert.equal(createFirstPaintStyle({}), null)
  assert.equal(createFirstPaintStyle({ first_paint_fallback: { enable: false } }), null)
})

test('paints only the root background when enabled', () => {
  const style = createFirstPaintStyle({
    first_paint_fallback: { enable: true }
  })

  assert.match(style, /html\s*\{[^}]*background-color:/)
  assert.match(style, /html\[data-theme="dark"\]/)
  assert.doesNotMatch(style, /body/)
  assert.doesNotMatch(style, /visibility/)
  assert.doesNotMatch(style, /aria-busy/)
})

test('selects a local main stylesheet when the primary URL is external', () => {
  assert.deepEqual(
    buildCriticalCssFallbacks(
      {
        main_css: 'https://example.com/theme.css',
        fontawesome: 'https://cdn.jsdelivr.net/npm/fa/fa.css'
      },
      { mainCss: 'css/index.css?v=5.7.3', fontAwesome: 'https://unpkg.com/fa/fa.css' }
    ),
    {
      main_css: 'css/index.css?v=5.7.3',
      fontawesome: 'https://unpkg.com/fa/fa.css'
    }
  )
})

test('does not create a duplicate local main stylesheet fallback', () => {
  assert.equal(
    buildCriticalCssFallbacks(
      { main_css: 'css/index.css?v=5.7.3', fontawesome: 'https://unpkg.com/fa/fa.css' },
      { mainCss: 'css/index.css?v=5.7.3', fontAwesome: 'https://cdn.jsdelivr.net/npm/fa/fa.css' }
    ).main_css,
    null
  )
})

test('creates a one-shot error handler for a fallback URL', () => {
  const attribute = createRetryAttribute('https://unpkg.com/theme.css?x="quoted"', true)

  assert.match(attribute, /^this\.onerror=null;this\.href=/)
  assert.match(attribute, /https:\/\/unpkg\.com\/theme\.css/)
})

test('does not add retry handlers while first paint fallback is disabled', () => {
  assert.equal(createRetryAttribute('https://unpkg.com/theme.css', false), null)
})
