const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The current injection block looks like this:
//       <div className="w-full max-w-md flex justify-center z-10 relative mb-[-12px]">
//          <div className={`text-[11px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full shadow-sm border-2 ${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'bg-red-50 text-red-500 border-red-100 shadow-red-100' : 'bg-blue-50 text-blue-500 border-blue-100 shadow-blue-100'} transition-colors duration-300 z-20`}>
//             Traffic: {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
//          </div>
//       </div>

const oldCounterRegex = /<div className="w-full max-w-md flex justify-center z-10 relative mb-\[-12px\]">[\s\S]*?<\/div>\s*<\/div>/;

const newCounter = `<div className="w-full max-w-md flex justify-center z-10 relative mb-[-10px] mt-4">
         <span className={\`text-[15px] font-black tracking-widest drop-shadow-sm \${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'text-red-500' : 'text-blue-500'} transition-colors duration-300 z-20\`}>
            {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
         </span>
      </div>`;

appContent = appContent.replace(oldCounterRegex, newCounter);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Traffic counter text simplified and container removed.');
