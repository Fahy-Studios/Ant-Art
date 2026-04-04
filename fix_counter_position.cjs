const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// I need to fix the overlapping issue and the size.
// The current counter block:
// <div className="w-full max-w-md flex justify-center z-10 relative mb-[-10px] mt-4">
//    <span className={`text-[15px] font-black tracking-widest drop-shadow-sm ${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'text-red-500' : 'text-blue-500'} transition-colors duration-300 z-20`}>
//       {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
//    </span>
// </div>

// The `mb-[-10px]` pulls the waiting list up over it! Let's remove the negative margin and adjust the size.
const oldCounterBlock = /<div className="w-full max-w-md flex justify-center z-10 relative mb-\[-10px\] mt-4">\s*<span className=\{`text-\[15px\] font-black tracking-widest drop-shadow-sm \$\{activeCounter >= MAX_SIMULTANEOUS_ANTS \? 'text-red-500' : 'text-blue-500'\} transition-colors duration-300 z-20`\}>\s*\{activeCounter\} \/ \{MAX_SIMULTANEOUS_ANTS\}\s*<\/span>\s*<\/div>/;

const newCounterBlock = `<div className="w-full max-w-md flex justify-center z-10 relative mt-4 mb-1">
         <span className={\`text-[12px] font-black tracking-[0.2em] drop-shadow-sm \${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'text-red-400' : 'text-blue-400'} transition-colors duration-300 z-20 opacity-80\`}>
            {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
         </span>
      </div>`;

appContent = appContent.replace(oldCounterBlock, newCounterBlock);

// I should also check if the waiting list has `pt-4` that I added earlier which makes it unnecessarily tall.
// `<div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 pt-4">`
appContent = appContent.replace(
  /className="w-full max-w-md bg-white\/60 backdrop-blur-md p-2 sm:p-3 rounded-\[1\.25rem\] sm:rounded-\[1\.5rem\] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 pt-4"/,
  `className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0"`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Counter adjusted.');
