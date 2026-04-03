const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Add Lock to lucide-react imports
appContent = appContent.replace(
  /import \{ RotateCcw, ArrowLeft, Star, List \} from 'lucide-react';/,
  `import { RotateCcw, ArrowLeft, Star, List, Lock } from 'lucide-react';`
);

// 2. Adjust Queue Container Height to exact 2.5 rows (h-40 is 160px, h-48 is 192px)
appContent = appContent.replace(
  /h-\[220px\] sm:h-\[250px\]/,
  `h-40 sm:h-48`
);

// 3. Insert Powerups container before the footer
const powerupsJSX = `      {/* Power-ups Section */}
      <div className="w-full max-w-md flex justify-center gap-4 sm:gap-6 mt-3 z-0 relative shrink-0 px-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <button disabled className="w-12 h-12 sm:w-14 sm:h-14 bg-white/50 backdrop-blur-md rounded-full shadow-sm border-[3px] border-white flex items-center justify-center text-slate-400 relative overflow-hidden opacity-90 cursor-not-allowed">
              <Lock size={22} strokeWidth={2.5} className="text-slate-400/80" />
            </button>
          </div>
        ))}
      </div>
`;

appContent = appContent.replace(
  /(\s*)(<\/div>\s*<footer)/,
  `$1${powerupsJSX}$2`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Powerups section added and queue height adjusted.');
