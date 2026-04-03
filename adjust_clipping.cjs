const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The user wants 30% of the third row visible, and reduced spacing between ant rows.
// The negative margin is currently `-mt-4` (which is -16px). Let's increase it to `-mt-6` (which is -24px) for tighter overlapping.
// Also, let's adjust the clipping height.
// Row 1: 55px
// Row 2: 55px - 24px = 31px
// Row 3 (30%): 31px * 0.30 = ~10px
// Total height = 55 + 31 + 10 = 96px.
// We'll set the clipping height to `h-[96px] sm:h-[110px]`.

appContent = appContent.replace(
  /className=\{`flex items-center justify-center transition-all \$\{bIdx === 0 \? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-4 z-0'\} \$\{bIdx === 0 && activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS \? 'opacity-40 grayscale cursor-not-allowed' : ''\}`\}/,
  `className={\`flex items-center justify-center transition-all \${bIdx === 0 ? 'cursor-pointer hover:brightness-110 drop-shadow-md z-10' : 'opacity-50 scale-90 pointer-events-none -mt-5 z-0'} \${bIdx === 0 && activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS ? 'opacity-40 grayscale cursor-not-allowed' : ''}\`}`
);

// We changed to -mt-5 to tighten it slightly more without squishing them totally. (-20px)
// Calculation:
// Row 1: 55px
// Row 2: 35px
// Row 3 (30%): ~10px
// Total: 100px

appContent = appContent.replace(
  /h-\[115px\] sm:h-\[130px\]/,
  `h-[100px] sm:h-[110px]`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Ant queue overlapping increased and clipping height set to 30% of 3rd row.');
