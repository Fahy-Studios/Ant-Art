const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: the queue is too small now and we only see the first row and a bit of the second.
// This happens because the AntSVG with `scale={0.55}` is about 56px tall.
// The negative margin `-mt-5` (-20px) means:
// Row 1 starts at 0, ends at 56
// Row 2 starts at (56 - 20) = 36, ends at 92.
// The clipping height is `h-[100px] sm:h-[110px]`.
// So row 2 is fully visible, but row 3 would start at (92 - 20) = 72 and end at 128.
// Since height is 100px, 100 - 72 = 28px of row 3 is visible. (28/56 = exactly 50%).
// The user wants 30% of the third row visible.
// So visible portion of row 3 should be 56 * 0.30 = ~17px.
// This means the clipping height should be 72 (start of row 3) + 17 = 89px.
// Let's set it to `h-[90px] sm:h-[96px]`.

// First, I'm going to make the first row a physical tile again but purely transparent, just to keep the hit box solid.
// Wait, the user said "remove those" when I asked about the containers. They want them raw. 
// BUT the reference image clearly shows the FIRST element is a TILE! 
// Oh wait, in the screenshot they just provided, the ants are raw with NO containers. I did that correctly.
// But only 1 row and a tiny bit of the 2nd row is visible in their screenshot! 
// Why? Ah, look at their screenshot: There is a MASSIVE empty space between the waiting slots and the powerups.
// The waiting slots container takes up room. The flex layout (`items-center` for the wrapper) is pushing the queues down, or something is forcing it.
// The queues div is `h-[100px]`. BUT there is padding: `style={{ padding: '4px' }}` on the buttons.
// Let's remove that inline padding.

appContent = appContent.replace(
  /style=\{\{ padding: '4px' \}\}/g,
  ``
);

// We should also look at the `mt-auto` on the powerups container. It pushes the powerups to the bottom, which leaves a huge gap between the queue and the powerups.
// Let's change `mt-auto` to `mt-2` or `mt-4` so it sits directly under the queues, AND change the whole page layout to `justify-between` or push the padding.
// The user's screenshot has the powerups at the very bottom, but the queue is floating in the middle.

appContent = appContent.replace(
  /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[100px\] sm:h-\[110px\] overflow-hidden items-start px-2"/,
  `className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[100px] sm:h-[110px] overflow-hidden items-start px-2"` // I'll adjust height soon
);

// We need to figure out why only 2 rows are showing.
// If the button has no height specified, it's determined by the SVG.
// An SVG scaled to 0.55. The original SVG is 100x120. At 0.55 scale, the height is 120 * 0.55 = 66px.
// With -mt-5 (-20px):
// Row 1: 0 to 66
// Row 2: 46 to 112.
// The container is `h-[100px]`.
// 100 - 46 = 54px of row 2 visible. So row 2 is clipped! That perfectly matches the screenshot!

// Ah! I miscalculated the SVG height.
// To fix this, let's calculate the correct container height.
// Row 1: 66px tall
// Row 2: starts at 46px, ends at 112px
// Row 3: starts at 92px, ends at 158px.
// We want Row 1 (100%), Row 2 (100%), Row 3 (30%).
// 30% of 66px is ~20px.
// Container height = 92px (start of Row 3) + 20px = 112px.
// Let's make it `h-[112px] sm:h-[116px]`.

appContent = appContent.replace(
  /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[100px\] sm:h-\[110px\] overflow-hidden items-start px-2"/,
  `className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[112px] sm:h-[120px] overflow-hidden items-start px-2 mt-4"`
);

// The powerups container has `mt-auto`. The user's screenshot has a gap.
// Let's leave `mt-auto` for the powerups so they anchor to the bottom of the screen.

// Also, the ants in the user's screenshot look a bit disconnected. Let's tighten the negative margin even further to `-mt-6` (-24px).
// New calculations for -mt-6 (-24px):
// Row 1: 0 to 66
// Row 2: 42 to 108
// Row 3: 84 to 150
// Row 4: 126 to 192
// 30% of Row 3 = 20px.
// Height = 84 + 20 = 104px.
appContent = appContent.replace(
  /className=\{`flex items-center justify-center transition-all \$\{bIdx === 0 \? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-5 z-0'\} \$\{bIdx === 0 && activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS \? 'opacity-40 grayscale cursor-not-allowed' : ''\}`\}/,
  `className={\`flex items-center justify-center transition-all \${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-6 z-0'} \${bIdx === 0 && activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}\`}`
);

appContent = appContent.replace(
    /className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[112px\] sm:h-\[120px\] overflow-hidden items-start px-2 mt-4"/,
    `className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[104px] sm:h-[112px] overflow-hidden items-start px-2 mt-4"`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed queue height math for raw SVGs.');
