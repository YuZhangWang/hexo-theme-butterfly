# First-paint fallback evidence

This directory contains the reproducible browser checks for the revised
`first_paint_fallback` implementation.

## Configuration

The feature is opt-in:

```yml
first_paint_fallback:
  enable: false
```

When enabled, the generated head paints only the document root:

```html
<style>html { background-color: #ffffff; }
html[data-theme="light"] { background-color: #ffffff; }
html[data-theme="dark"] { background-color: #0e0e0e; }</style>
```

It does not hide `body`, set `aria-busy`, or run a reveal timer.

Critical styles retain their existing blocking behavior and use a one-shot
fallback only when the configured primary URL differs from the fallback:

```html
<link rel="stylesheet" href="/custom-theme.css"
      onerror="this.onerror=null;this.href=&quot;/css/index.css?v=5.7.3&quot;">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.3.1/css/all.min.css"
      onerror="this.onerror=null;this.href=&quot;https://unpkg.com/@fortawesome/fontawesome-free@7.3.1/css/all.min.css&quot;">
```

## Browser checks

Environment:

- Hexo 8.1.2
- Butterfly 5.7.3 at the revised PR head
- Microsoft Edge 158.0.4370.61, headless
- 1280x900 desktop and 390x844 mobile viewports

The automated checks covered:

1. Default configuration emits no fallback style or retry handlers.
2. Enabled configuration paints the expected root background while the main
   stylesheet is delayed.
3. `body` remains visible throughout loading.
4. A failed custom `main_css` URL retries once from the local theme stylesheet;
   navigation returns to its normal `display: flex` state.
5. A failed Font Awesome URL retries from unpkg.
6. Under a CSP that blocks inline event handlers, the page stays visible
   instead of remaining permanently hidden.
7. The fallback layout remains usable at a mobile viewport.

All assertions passed. Raw state is available in `qa-results.json`.

## Screenshots

### Main stylesheet 404 recovered through local fallback

![Main stylesheet fallback](./css-404-fallback.png)

### CSP blocks retry scripting; page remains visible

The CSP test intentionally leaves the page unstyled because the retry handler
cannot run. The important regression check is that the document is no longer
hidden indefinitely.

![CSP keeps the page visible](./csp-visible-no-retry.png)

### Mobile fallback

![Mobile fallback](./css-404-fallback-mobile.png)

### Font Awesome fallback

![Font Awesome fallback](./fontawesome-fallback.png)
