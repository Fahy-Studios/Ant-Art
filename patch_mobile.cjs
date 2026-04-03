const fs = require('fs');
const path = require('path');

// 1. Patch App.tsx
const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

appContent = appContent.replace(
  /const containerWidth = containerRef\.current\.clientWidth - 32; \/\/ 32px padding\s*\/\/ Leave some vertical room for queues and UI\s*const containerHeight = window\.innerHeight \* 0\.45; \/\/ Adjusted slightly for bottom nav/,
  `const containerWidth = containerRef.current.clientWidth;
        const containerHeight = containerRef.current.clientHeight;`
);

appContent = appContent.replace(
  /<div className="min-h-screen bg-\[#eff6ff\] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-32">/,
  `<div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col items-center p-4 select-none overflow-hidden touch-manipulation pb-24">`
);

appContent = appContent.replace(
  /<header className="w-full max-w-md flex justify-between items-center mb-4 mt-2">/,
  `<header className="w-full max-w-md flex justify-between items-center mb-2 mt-2 shrink-0">`
);

appContent = appContent.replace(
  /<div className="flex-1 flex flex-col items-center w-full max-w-md justify-center" ref=\{containerRef\}>/,
  `<div className="flex-1 flex flex-col items-center w-full max-w-md justify-center min-h-0 relative" ref={containerRef}>`
);

appContent = appContent.replace(
  /<div className="relative flex flex-col items-center justify-center z-0 pt-2 mb-2 w-full h-full min-h-\[40vh\]">/,
  `<div className="relative flex flex-col items-center justify-center z-0 w-full h-full">`
);

appContent = appContent.replace(
  /<div className="w-full max-w-md bg-white\/60 backdrop-blur-md p-3 sm:p-4 rounded-\[1\.5rem\] sm:rounded-\[2rem\] shadow-sm border border-white flex justify-center mb-4 z-0 relative overflow-x-auto no-scrollbar">/,
  `<div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center mb-2 z-0 relative overflow-x-auto no-scrollbar shrink-0">`
);

appContent = appContent.replace(
  /<div className="w-full max-w-md bg-white\/90 backdrop-blur-md p-3 sm:p-4 rounded-\[1\.5rem\] sm:rounded-\[2rem\] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center flex-wrap z-0 relative">/,
  `<div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-lg border border-white flex gap-2 sm:gap-3 justify-center flex-wrap z-0 relative shrink-0">`
);

appContent = appContent.replace(
  /<footer className="mt-2 w-full max-w-md py-1 text-center">/,
  `<footer className="mt-2 w-full max-w-md py-1 text-center shrink-0">`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('App.tsx patched');

// 2. Patch StartScreen.tsx
const startPath = path.join(__dirname, 'src/components', 'StartScreen.tsx');
let startContent = fs.readFileSync(startPath, 'utf-8');

startContent = startContent.replace(
  /<div className="min-h-screen bg-\[#eff6ff\] text-slate-800 font-sans flex flex-col p-6 select-none relative overflow-hidden">/,
  `<div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans flex flex-col p-6 pb-24 select-none relative overflow-hidden">`
);

startContent = startContent.replace(
    /const containerWidth = containerRef\.current\.clientWidth - 32; \/\/ 32px padding/g,
    `const containerWidth = containerRef.current.clientWidth;`
);

fs.writeFileSync(startPath, startContent, 'utf-8');
console.log('StartScreen.tsx patched');

// 3. Patch LevelSelect.tsx
const levelSelectPath = path.join(__dirname, 'src/components', 'LevelSelect.tsx');
let levelSelectContent = fs.readFileSync(levelSelectPath, 'utf-8');

levelSelectContent = levelSelectContent.replace(
  /<div className="min-h-screen bg-\[#eff6ff\] text-slate-800 font-sans p-4 flex flex-col items-center">/,
  `<div className="fixed inset-0 bg-[#eff6ff] text-slate-800 font-sans p-4 pb-24 flex flex-col items-center overflow-y-auto no-scrollbar">`
);

fs.writeFileSync(levelSelectPath, levelSelectContent, 'utf-8');
console.log('LevelSelect.tsx patched');

