const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Re-center the grid. `justify-end` pushes it entirely to the bottom. 
// Using `justify-center` will distribute the remaining space equally top and bottom.
appContent = appContent.replace(
  /className="flex-1 flex flex-col items-center w-full max-w-md justify-end min-h-0 relative shrink-0" ref=\{containerRef\}/,
  `className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative shrink-0" ref={containerRef}`
);
appContent = appContent.replace(
  /className="relative flex flex-col items-center justify-end z-0 w-full h-full"/,
  `className="relative flex flex-col items-center justify-center z-0 w-full h-full"`
);

// 2. Increase spacing between columns (gap-2 -> gap-4) and increase container height
// Old height: h-[88px] sm:h-[96px]
// New height: roughly 155px to account for scale 0.75 ants and -mt-4 overlap.
// At scale 0.75, ants are ~90px tall. 
// Row 1: 0 to 90
// Row 2 (-mt-4 = -16px): 74 to 164
// Row 3 (-mt-4 = -16px): 148 to 238
// 30% of Row 3 is ~27px. 148 + 27 = 175px.
appContent = appContent.replace(
  /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[88px\] sm:h-\[96px\] overflow-hidden items-start px-2 mt-1"/,
  `className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-[175px] sm:h-[185px] overflow-hidden items-start px-2 mt-1"`
);

// 3. Adjust overlap. Replace -mt-8 with -mt-4 so they are more spaced out vertically.
appContent = appContent.replace(
  /className=\{`flex items-center justify-center transition-all \$\{bIdx === 0 \? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-8 z-0'\} \$\{bIdx === 0 && activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS \? 'opacity-40 grayscale cursor-not-allowed' : ''\}`\}/,
  `className={\`flex items-center justify-center transition-all \${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-60 scale-95 pointer-events-none -mt-4 z-0'} \${bIdx === 0 && activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}\`}`
);

// 4. Increase Ant SVG scale from 0.55 to 0.75 ONLY for the queue.
// We can do this by finding the queue block.
const queueBlockStart = appContent.indexOf('queues.map((queue, qIdx)');
if (queueBlockStart !== -1) {
    const queueBlockEnd = appContent.indexOf('{/* Power-ups Section */}', queueBlockStart);
    let queueStr = appContent.substring(queueBlockStart, queueBlockEnd);
    
    // Replace scale=0.55 with 0.75
    queueStr = queueStr.replace(/scale=\{0\.55\}/g, 'scale={0.75}');
    
    // Adjust the empty placeholder div to match new size
    queueStr = queueStr.replace(
        /className="w-12 sm:w-14 h-\[40px\] flex items-center justify-center"/,
        `className="w-16 sm:w-20 h-[60px] flex items-center justify-center"`
    );
    
    appContent = appContent.substring(0, queueBlockStart) + queueStr + appContent.substring(queueBlockEnd);
}

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Grid centered, queues scaled up and spaced out.');
