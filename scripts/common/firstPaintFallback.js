'use strict'

const colorPattern = /^(?:#|rgb|rgba|hsl|hsla)/i

const selectFallback = (primary, fallback) => {
  if (!primary || !fallback || primary === fallback) return null
  return fallback
}

const buildCriticalCssFallbacks = (asset, candidates) => {
  return {
    main_css: selectFallback(asset.main_css, candidates.mainCss),
    fontawesome: selectFallback(asset.fontawesome, candidates.fontAwesome)
  }
}

const createFirstPaintStyle = theme => {
  const config = theme && theme.first_paint_fallback
  if (!config || config.enable !== true) return null

  const configuredBackground = typeof theme.background === 'string' && colorPattern.test(theme.background)
    ? theme.background.trim()
    : null
  const light = configuredBackground || '#ffffff'
  const dark = configuredBackground || '#0e0e0e'
  const initial = theme.display_mode === 'dark' ? dark : light

  return [
    `html { background-color: ${initial}; }`,
    `html[data-theme="light"] { background-color: ${light}; }`,
    `html[data-theme="dark"] { background-color: ${dark}; }`
  ].join('\n')
}

const createRetryAttribute = (url, enabled) => {
  if (!enabled || !url) return null
  return `this.onerror=null;this.href=${JSON.stringify(url)}`
}

module.exports = {
  buildCriticalCssFallbacks,
  createFirstPaintStyle,
  createRetryAttribute
}
