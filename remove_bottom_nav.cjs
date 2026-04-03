const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Remove `<BottomNav {...navHandlers} activeTab="start" />` from the gameplay return statement.
// The gameplay return statement is the final `return (` block.

// We will find the very last occurrence of `<BottomNav` and remove it, since that's the one in the gameplay UI.
const lastBottomNavIndex = appContent.lastIndexOf('<BottomNav {...navHandlers} activeTab="start" />');

if (lastBottomNavIndex !== -1) {
    appContent = appContent.substring(0, lastBottomNavIndex) + appContent.substring(lastBottomNavIndex + '<BottomNav {...navHandlers} activeTab="start" />'.length);
}

// Since the bottom nav is removed, we don't need the massive `pb-24` padding at the bottom of the game container anymore. 
// We should change it to a smaller padding like `pb-6` so the grid uses the full screen.
appContent = appContent.replace(
    /<div className="fixed inset-0 bg-\[#eff6ff\] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-24">/,
    '<div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-6">'
);

// We should also check if the queue container clipping height should be adjusted now that we have more screen space.
// `h-[190px] sm:h-[220px]` might be too small now.
// Let's increase it to `h-[220px] sm:h-[250px]` so 3 rows can comfortably show and the 4th row is clipped.
appContent = appContent.replace(
    /h-\[190px\] sm:h-\[220px\]/,
    'h-[220px] sm:h-[250px]'
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Removed bottom nav from gameplay and adjusted padding.');
