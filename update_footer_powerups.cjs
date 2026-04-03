const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Remove the footer completely
appContent = appContent.replace(
  /<footer className="mt-2 w-full max-w-md py-1 text-center shrink-0">[\s\S]*?<\/footer>/,
  ''
);

// 2. Wrap Powerups in a visually distinct container similar to the reference.
// The reference has them sitting in a white/translucent pill-shaped container sitting at the bottom.
const oldPowerupsRegex = /\{\/\* Power-ups Section \*\/\}[\s\S]*?<\/div>(\s*<GameOverlay)/;

const newPowerupsJSX = `{/* Power-ups Section */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm border border-white flex justify-center gap-3 sm:gap-4 mt-auto mb-2 z-0 relative shrink-0">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <button disabled className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-400 relative overflow-hidden opacity-80 cursor-not-allowed">
              <Lock size={20} strokeWidth={2.5} className="text-slate-400/80 mb-0.5" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Locked</span>
            </button>
          </div>
        ))}
      </div>$1`;

appContent = appContent.replace(oldPowerupsRegex, newPowerupsJSX);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Removed footer text and boxed the powerups.');
