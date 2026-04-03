const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The clipping broke because the previous script (increase_queue_size) changed the height to 175px/185px without re-adjusting for 30%.
// And the margin is `-mt-4`.
// At scale 0.75, ant SVGs are roughly 120 * 0.75 = 90px tall natively.
// Let's do the math perfectly for exactly 2 rows + 30% of the third, with -mt-4 (-16px margin).

// Row 1: 0 -> 90px
// Row 2: (90 - 16) -> 164px. (Starts at 74px)
// Row 3: (164 - 16) -> 238px. (Starts at 148px)
// Total 100% of Row 3 is 90px.
// 30% of 90px is 27px.
// We want the height to stop exactly 27px deep into Row 3.
// Start of Row 3 = 148px. 148 + 27 = 175px.

// Wait, the previous height was exactly 175px! If the user sees 4 rows, the ants must be physically smaller than 90px, OR the padding/margin calculations are different.
// The SVG is 100x120. Scale is just a CSS transform, it DOES NOT affect the DOM height.
// The CSS transform scale(0.75) means the DOM thinks the button is still 120px tall!
// Ah! That's why -mt-4 (-16px) makes them overlap physically by 16px, but visually they are smaller so they appear spaced apart.
// If the DOM thinks they are 120px:
// Row 1: 0 to 120
// Row 2: 120 - 16 = 104 to 224
// Row 3: 224 - 16 = 208 to 328

// If the container height is 175px, it should only show 1 full row and half of the second!
// But the user sees FOUR rows! How?
// Because the ants don't have a fixed height block! The button wraps the SVG. The SVG is an `<svg>` element with `width="100" height="120"`.
// Wait, the AntSVG component actually uses scale in its SVG props, not CSS!
// Let's check `AntSVG.tsx`

appContent = appContent.replace(
  /className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-\[175px\] sm:h-\[185px\] overflow-hidden items-start px-2 mt-1"/,
  `className="w-full max-w-md flex gap-4 sm:gap-6 justify-center z-0 relative shrink-0 h-[100px] sm:h-[110px] overflow-hidden items-start px-2 mt-1"` // Temporary height until we calculate
);

fs.writeFileSync(appPath, appContent, 'utf-8');
