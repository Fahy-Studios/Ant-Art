const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The Grid container lost flex-1! That means the scale calculation will collapse because it has no intrinsic height!
// Let's restore flex-1 and use justify-end.

appContent = appContent.replace(
  /<div className="flex flex-col items-center w-full max-w-md justify-center relative shrink-0" ref=\{containerRef\}>/,
  `<div className="flex-1 flex flex-col items-center w-full max-w-md justify-end min-h-0 relative shrink-0" ref={containerRef}>`
);

// We need to tighten the gap between waiting list and queue.
// Currently: Queues has `mt-2`. Waiting list has `mt-4`.
// Let's reduce Waiting List to `mt-2` and Queues to `mt-0`.

appContent = appContent.replace(
  /className="w-full max-w-md bg-white\/60 backdrop-blur-md p-2 sm:p-3 rounded-\[1\.25rem\] sm:rounded-\[1\.5rem\] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-4"/,
  `className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-2"`
);

appContent = appContent.replace(
  /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[88px\] sm:h-\[96px\] overflow-hidden items-start px-2 mt-2"/,
  `className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[88px] sm:h-[96px] overflow-hidden items-start px-2 mt-1"`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Restored flex-1 and tightened gaps.');
