const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const superAntButtonCode = `        <div className="flex flex-col items-center">
            <button onClick={() => setSuperAntPowerupActive(!superAntPowerupActive)} className={\`w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-slate-100 rounded-2xl shadow-inner flex flex-col items-center justify-center text-slate-600 relative overflow-hidden transition-all \${superAntPowerupActive ? 'bg-purple-100 ring-2 ring-purple-400 text-purple-600' : 'hover:bg-slate-200'}\`}>
              <Star size={24} strokeWidth={2.5} className={\`mb-0.5 \${superAntPowerupActive ? 'text-purple-500' : 'text-slate-500'}\`} />
              <span className="text-[9px] font-bold uppercase tracking-wider">Super</span>
            </button>
          </div>
`;

code = code.replace(/\{\[4\]\.map\(\(i\) => \([\s\S]*?<\/div>\s*\)\)\}/, superAntButtonCode);

fs.writeFileSync('src/App.tsx', code);
console.log('Patched Button');
