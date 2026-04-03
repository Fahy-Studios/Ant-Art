const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// If the SVG has whitespace inside its viewBox, it messes up the visual overlap calculations.
// The padding we removed from the style earlier was causing the row 2 to be pushed further down.
// With -mt-6 it should look much better now.

// Wait, looking at the user's screenshot, the ants are physically VERY small and squished vertically.
// Let's verify the class string.
// className={`flex items-center justify-center transition-all ${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-6 z-0'} ...`}
// Wait! `scale-90` is scaling the container, but it doesn't affect the CSS layout box of the container, it only affects the visual rendering!
// This means the gap between elements REMAINS the unscaled 66px!
// To fix this, we need to apply scaling to the actual SVG component, not via CSS transform, or use `h-` classes on the button so it actually takes up less space.
// If the SVG is 66px tall, `scale-90` makes it look 59px tall, but it still takes up 66px of space.
// So the negative margin has to overcome the blank 7px AND the actual overlap we want!

// Let's replace `scale-90` with actual width/height classes to shrink the container, or just increase the negative margin massively.
// Let's increase negative margin to `-mt-8` (-32px) to force a tight visual overlap.

appContent = appContent.replace(
  /-mt-6/g,
  `-mt-8`
);

// If -mt-8 (-32px):
// Row 1: 0 to 66
// Row 2: 34 to 100
// Row 3: 68 to 134
// 30% of Row 3 = ~20px.
// Height = 68 + 20 = 88px.

appContent = appContent.replace(
    /h-\[104px\] sm:h-\[112px\]/,
    `h-[88px] sm:h-[96px]`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Adjusted margins to account for scale transform bounding box.');
