# First paint guard reproduction

## Symptom

When the critical stylesheet is delayed, Butterfly can paint the raw document
before its layout rules are active. The reduced reproduction uses the unmodified
theme layout and deliberately makes the main stylesheet non-blocking while
delaying its response for 1.5 seconds. This models the slow/intercepted style
delivery reported in:

- https://github.com/jerryc127/hexo-theme-butterfly/issues/65
- https://github.com/jerryc127/hexo-theme-butterfly/issues/357
- https://github.com/jerryc127/hexo-theme-butterfly/issues/372
- https://github.com/jerryc127/hexo-theme-butterfly/issues/910
- https://github.com/jerryc127/hexo-theme-butterfly/issues/1731

## Before

`before-early.png` is captured 450 ms after navigation starts. The raw avatar is
painted at its intrinsic size while the document still has no active theme CSS.
`before-ready.png` is captured after the stylesheet finishes.

## After

`after-early.png` is captured at the same point with `first_paint_guard` enabled.
The body is hidden and only the configured background color is painted.
`after-ready.png` confirms the normal layout is revealed after both critical
stylesheets load.

## Failure fallback

`timeout-fallback.png` is captured after the main stylesheet is aborted and the
configured 3000 ms timeout expires. The guard removes itself, so an unavailable
CDN cannot leave the page hidden indefinitely.

## Reproduce

The theme was installed in a clean Hexo starter project, generated with
`hexo generate`, and tested with Microsoft Edge through Playwright.

1. Generate the site.
2. Run `node evidence/first-paint-guard/capture-first-paint.js after delay`.
3. To exercise the fallback, run
   `node evidence/first-paint-guard/capture-first-paint.js fallback timeout`.

The capture script expects Playwright Core and a local Edge installation. It
serves `public/` on `127.0.0.1:4024`, delays or aborts the main CSS request, and
captures the state before and after the stylesheet resolves.
