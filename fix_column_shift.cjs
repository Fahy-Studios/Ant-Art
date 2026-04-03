const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: "when a column of ants becomes empty, the position of the remaining column shift slightly, why?"
// This happens because the width of the placeholder element `div` shown when `queue.length === 0` is not perfectly identical to the physical width of an ant button!
// The empty placeholder is: `<div className="w-16 sm:w-20 h-[60px] flex items-center justify-center"></div>`
// `w-16` is 64px. `sm:w-20` is 80px.
// But the AntSVG at `scale={0.75}` has an SVG width of 46px.
// So the button wrapping the SVG is taking up exactly 46px of width, or however wide the SVG is internally.
// Wait, the SVG has `width="46"`. The button has `className="flex items-center justify-center"`. So its width is exactly 46px.
// When the queue empties, the placeholder `w-16` (64px) appears, which is 18px WIDER than the ant!
// This extra width in the Flexbox parent pushes all the other columns slightly sideways.

// To fix this, we need the empty placeholder to have the EXACT same physical dimensions as the Ant button.
// Instead of Tailwind w- classes, we can just give it `style={{ width: '46px', height: '60px' }}`.

appContent = appContent.replace(
  /className="w-16 sm:w-20 h-\[60px\] flex items-center justify-center"/g,
  `style={{ width: '46px', height: '60px' }} className="flex items-center justify-center"`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Empty queue placeholder width fixed to exactly match an ant.');
