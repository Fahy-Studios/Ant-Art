const fs = require('fs');

// We need to prevent the `App` from rendering continuously when idle.
// Why would `App` render if NO ants are moving?
// The console log showed `activeAnts: 0` but `reactRendersThisSecond: 4`. 
// 4 times a second could just be React DevTools polling or Vite HMR checks.
// The frame drops of `40ms` (which means it took 40ms to draw one frame, dropping the FPS to ~25 for that one frame) are typical JS garbage collection pauses in Chrome.
// Creating functions inside `requestAnimationFrame` creates garbage.
// Let's look at `render` in `App.tsx`:
// `const offset = GRID_GAP / 2 + 10;`
// `grid.forEach((rowTiles, r) => { rowTiles.forEach(...) })`
// It iterates 100 tiles 60 times a second, drawing roundRects.
// Calling `ctx.roundRect` 100 times * 60 = 6,000 roundRects per second.
// That is perfectly fine for Canvas.

// Let's remove the console.warn spam that was filling your console log and worsening the drops.
