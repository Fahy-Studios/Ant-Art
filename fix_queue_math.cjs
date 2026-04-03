const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The SVG inside AntSVG is actually hardcoded to width="46" height="60"!
// The CSS transform `scale(0.75)` applies ON TOP of that 60px height.
// A CSS transform `scale(0.75)` DOES NOT affect the DOM height. The button still takes up 60px of physical space!
// The margin `-mt-4` (-16px) creates a 16px physical overlap.
// Row 1: 0 to 60px
// Row 2: (60 - 16) = 44 to 104px
// Row 3: (104 - 16) = 88 to 148px
// Visually, the ant is 60 * 0.75 = 45px tall.
// Because it's scaled from the center, the top and bottom 7.5px are empty visual space!
// Physical Top: 0. Visual Top: 7.5. Physical Bottom: 60. Visual Bottom: 52.5.
// Physical Row 2: 44. Visual Top: 44 + 7.5 = 51.5. Visual Bottom: 44 + 52.5 = 96.5.
// Physical Row 3: 88. Visual Top: 88 + 7.5 = 95.5. Visual Bottom: 88 + 52.5 = 140.5.

// The user wants:
// 2 full rows (visually ends at 96.5)
// 30% of the 3rd row. 3rd row visual height is 45px. 30% of 45px = 13.5px.
// We need to cut at Visual Top of Row 3 (95.5) + 13.5px = 109px!

// So the correct container height should be EXACTLY 109px.
// 109px is roughly `h-[110px]`.
appContent = appContent.replace(
  /className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-\[100px\] sm:h-\[110px\] overflow-hidden items-start px-2 mt-1"/,
  `className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-[109px] sm:h-[114px] overflow-hidden items-start px-2 mt-1"`
);

// We should also look at the overlap visually.
// Visual Bottom Row 1: 52.5. Visual Top Row 2: 51.5.
// This means Row 2 is basically touching Row 1. (1px overlap).
// If the user wants to tighten them more, we should increase negative margin to -mt-5 (-20px) or -mt-6 (-24px).
// But in the user's latest screenshot, they looked visually detached. Wait, no, they overlapped nicely.
// Let's leave -mt-4 and just set the height to 109px.

// The user also requested: "giving grid more vertical space".
// If the queue is 109px, it takes up much less space than 175px, naturally giving the grid more space because `justify-center` distributes the remaining space.

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed queue math and gave grid more space.');
