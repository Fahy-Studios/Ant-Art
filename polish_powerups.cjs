const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The Powerups were accidentally inserted INSIDE the queues container.
// Let's remove them from inside the `</div>` and put them outside.

appContent = appContent.replace(
  /(\s*)\{\/\* Power-ups Section \*\/\}[\s\S]*?<\/div>\s*<\/div>/,
  `\n      </div>$1{/* Power-ups Section */}
      <div className="w-full max-w-md flex justify-center gap-3 sm:gap-4 mt-2 sm:mt-3 z-0 relative shrink-0 px-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <button disabled className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-sm border-2 border-white flex flex-col items-center justify-center text-slate-400 relative overflow-hidden opacity-80 cursor-not-allowed">
              <Lock size={20} strokeWidth={2.5} className="text-slate-400/80 mb-0.5" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Locked</span>
            </button>
          </div>
        ))}
      </div>`
);

// We need to adjust the queues container height to be slightly smaller so the powerups fit perfectly.
// It is currently `h-40 sm:h-48`. Let's change it to a custom pixel value to be precise: exactly 2.5 rows.
// An ant block is h-14 (56px) to h-16 (64px) + gap-1 (4px) or gap-2 (8px).
// 2 full rows + 1 half row = 56 + 4 + 56 + 4 + 28 = 148px (plus padding).
// Let's use `h-[160px] sm:h-[180px]`.
appContent = appContent.replace(
    /h-40 sm:h-48/,
    `h-[160px] sm:h-[180px]`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Powerups location and queue height polished.');
