const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The Waiting List container currently has `mt-2`. Let's increase it to `mt-6` to add some padding.
// The exact string to replace:
// className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-2"

appContent = appContent.replace(
  /className="w-full max-w-md bg-white\/60 backdrop-blur-md p-2 sm:p-3 rounded-\[1\.25rem\] sm:rounded-\[1\.5rem\] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-2"/,
  `className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-6"`
);

// If the grid was changed back to `justify-center` in the previous step, it means the entire grid block is centered in the available space, putting half the remaining space ABOVE it and half BELOW it.
// The gap between the Grid and Waiting List will be 1/2 of the remaining vertical space PLUS the `mt-6` we just added.
// This should be a nice, slightly larger gap.

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Padding increased between Grid and Waiting list.');
