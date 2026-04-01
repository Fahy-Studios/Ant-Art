const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const regex = /\}\s*\}\s*setActiveBlobs\(prev => prev\.map\(a => a\.id === id \? \{ \.\.\.a, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance\.now\(\), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant\.lastDir, isEating: false \} : a\)\);\s*return; \/\/ Skip normal eating logic!\s*\}/g;

appContent = appContent.replace(regex, `}
                }
                setActiveBlobs(prev => prev.map(a => a.id === id ? { ...a, row: nextR, col: nextC, prevRow: row, prevCol: col, startTime: performance.now(), duration: 120, moveProgress: 0, lastDir: dir, prevDir: ant.lastDir, isEating: false } : a));
                return; // Skip normal eating logic!
            }`);

fs.writeFileSync(appPath, appContent);
