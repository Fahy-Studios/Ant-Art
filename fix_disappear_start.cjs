const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

const oldCode = `        setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
      } else {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 1000, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      }`;

const newCode = `      }
      
      if (digit <= 0) {
        // Start disappearing animation
        setActiveBlobs(prevAbs => prevAbs.map(a => a.id === id ? { ...a, isDisappearing: true, startTime: performance.now(), duration: 1000, moveProgress: 0, prevRow: a.row, prevCol: a.col } : a));
      } else {
        setActiveBlobs(prevAbs => prevAbs.filter(a => a.id !== id));
      }`;

appContent = appContent.replace(oldCode, newCode);
fs.writeFileSync(appPath, appContent);
