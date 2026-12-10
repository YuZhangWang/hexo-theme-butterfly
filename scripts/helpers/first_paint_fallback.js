'use strict'

const {
  createFirstPaintStyle,
  createRetryAttribute
} = require('../common/firstPaintFallback')

hexo.extend.helper.register('firstPaintFallbackStyle', function () {
  return createFirstPaintStyle(this.theme)
})

hexo.extend.helper.register('criticalCssRetry', function (url) {
  const enabled = this.theme.first_paint_fallback && this.theme.first_paint_fallback.enable === true
  return createRetryAttribute(url ? this.url_for(url) : null, enabled)
})
