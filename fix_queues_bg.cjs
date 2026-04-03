const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The user wants to remove the container styles (the white background, blur, padding, borders, shadows) from the queues.
// Currently it is:
// <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[160px] sm:h-[180px] overflow-hidden items-start">

appContent = appContent.replace(
  /<div className="w-full max-w-md bg-white\/90 backdrop-blur-md p-3 sm:p-4 rounded-\[1\.5rem\] sm:rounded-\[2rem\] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-\[160px\] sm:h-\[180px\] overflow-hidden items-start">/,
  `<div className="w-full max-w-md flex gap-2 sm:gap-3 justify-center z-0 relative shrink-0 h-[140px] sm:h-[150px] overflow-hidden items-start px-2">`
);

// The user also wants to reduce the spacing between each row.
// Currently the columns have: className="flex flex-col gap-1 sm:gap-2 items-center"
// Let's reduce gap to `-space-y-1` or `gap-0.5` or `gap-0` depending on visual tightness.
// A slightly negative margin looks like they are tightly packed.
appContent = appContent.replace(
  /className="flex flex-col gap-1 sm:gap-2 items-center"/g,
  `className="flex flex-col gap-0 items-center"`
);

// We should also adjust the height constraint now that there's no padding and no gaps.
// h-[140px] is enough for ~2.5 ants (approx 56px each with 0 gap).

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Queues container removed and rows tightened.');
