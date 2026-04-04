const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Remove the counter from the header
const headerCounterRegex = /<span className=\{\`text-\[10px\] font-bold uppercase tracking-widest px-2 py-0\.5 rounded-full mt-1 \$\{activeCounter >= MAX_SIMULTANEOUS_ANTS \? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'\}\`\}>\s*Traffic: \{activeCounter\} \/ \{MAX_SIMULTANEOUS_ANTS\}\s*<\/span>/;
appContent = appContent.replace(headerCounterRegex, '');

// 2. Inject the counter exactly above the waiting slots container
const waitingSlotsTarget = /<div className="w-full max-w-md bg-white\/60 backdrop-blur-md p-2 sm:p-3 rounded-\[1\.25rem\] sm:rounded-\[1\.5rem\] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 mt-6">/;

const counterInjection = `      <div className="w-full max-w-md flex justify-center z-10 relative mb-[-12px]">
         <div className={\`text-[11px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full shadow-sm border-2 \${activeCounter >= MAX_SIMULTANEOUS_ANTS ? 'bg-red-50 text-red-500 border-red-100 shadow-red-100' : 'bg-blue-50 text-blue-500 border-blue-100 shadow-blue-100'} transition-colors duration-300 z-20\`}>
            Traffic: {activeCounter} / {MAX_SIMULTANEOUS_ANTS}
         </div>
      </div>
      
      <div className="w-full max-w-md bg-white/60 backdrop-blur-md p-2 sm:p-3 rounded-[1.25rem] sm:rounded-[1.5rem] shadow-sm border border-white flex justify-center z-0 relative overflow-x-auto no-scrollbar shrink-0 pt-4">`;

appContent = appContent.replace(waitingSlotsTarget, counterInjection);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Traffic counter moved down above waiting slots.');
