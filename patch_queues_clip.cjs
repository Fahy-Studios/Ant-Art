const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The user wants:
// 1. Grid visible
// 2. Waiting list visible
// 3. First two rows and half of the third of the queue visible. No scrolling needed.
// This means the queue container should be fixed in height and simply clip/hide the overflow at the bottom.

// First, we revert the `flex-1` min-height constraint on the grid to ensure it takes its natural shape but can shrink if needed
// Actually, it is currently `<div className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative" ref={containerRef}>`
// That's fine.

// Now for the queue container:
// Find:
// <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center flex-wrap z-0 relative shrink-0">
// Replace with:
// A container with a fixed max height (e.g. `h-[220px]` or `max-h-[220px]`) and `overflow-hidden` so it just clips off.
// Let's use `max-h-[200px]` (approx 2.5 rows of ants + padding) and `overflow-hidden`.
// Let's test with `h-[180px] sm:h-[200px]` to strictly clip it.
// Wait, `flex-wrap` is still there. If we clip it, we don't want flex-wrap because it might break lines. We want columns side by side.
// They are rendered as columns:
// <div key={qIdx} className="flex flex-col gap-1 sm:gap-2 items-center">
// So `flex-wrap` on the parent is fine if they don't exceed width.

// Let's replace the queue container classes:
appContent = appContent.replace(
  /<div className="w-full max-w-md bg-white\/90 backdrop-blur-md p-3 sm:p-4 rounded-\[1\.5rem\] sm:rounded-\[2rem\] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center flex-wrap z-0 relative shrink-0">/,
  `<div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[190px] sm:h-[220px] overflow-hidden items-start">`
);

// We added `h-[190px]` (roughly padding + 2.5 ants), `overflow-hidden`, and `items-start` so they align to top inside the clipped box.
// Also removed `flex-wrap` to ensure they stay in a single row of columns.

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Queues clipping patched');
